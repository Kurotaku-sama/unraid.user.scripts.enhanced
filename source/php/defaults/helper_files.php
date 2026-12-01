<?
// Files of the plugin: locks, writing a file in one piece and JSON files.
// The same file in every plugin of the author, a change goes into all of them at once.

// ========================
// Locks
// ========================

// The lock of a file lives in a file of its own next to it, ".<name>.lock".
// Writes replace a file through rename, a lock on the file itself would stay on the replaced one.

// Takes the lock of a file, waits while another process holds it. Null when the lock file cannot be created.
// The lock lasts until release_lock() or until the process ends.
function open_file_lock($path) {
    $dir = dirname($path);

    if (!is_dir($dir) && !@mkdir($dir, 0755, true))
        return null;

    $name = basename($path);
    $lock_path = "{$dir}/.{$name}.lock";

    // Read only: on the boot drive (mounted with flush) closing a write handle costs about 100 ms.
    // A missing lock file is created. Close on exec (e): a started program must not inherit the lock
    $handle = @fopen($lock_path, 're');

    if (!$handle)
        $handle = @fopen($lock_path, 'ce');

    if (!$handle)
        return null;

    flock($handle, LOCK_EX);
    return $handle;
}

// Releases a lock and closes its file
function release_lock($handle) {
    flock($handle, LOCK_UN);
    fclose($handle);
}

// ========================
// Writing a file in one piece
// ========================

// Writes a file so that every reader sees either the old or the new content, never half of it.
// The content goes into a hidden temporary file next to the target, which is then renamed over the target.
// A crash or a full drive before the rename leaves the old file untouched.
// The temporary name is unique per call, two processes never write into the same temporary file.
function write_file_atomic($path, $content, $mode = null) {
    $dir = dirname($path);
    $name = basename($path);
    $suffix = bin2hex(random_bytes(4));
    $temp_path = "{$dir}/.{$name}.{$suffix}.tmp";

    $handle = @fopen($temp_path, 'xe');

    if (!$handle)
        return false;

    $written = fwrite($handle, $content);
    fflush($handle);

    // fsync() exists from PHP 8.1 on, it brings the content onto the drive before the rename
    if (function_exists('fsync'))
        fsync($handle);

    fclose($handle);

    if ($mode !== null)
        @chmod($temp_path, $mode);

    // A short write (full drive) keeps the old file
    if ($written === strlen($content) && @rename($temp_path, $path))
        return true;

    @unlink($temp_path);
    return false;
}

// ========================
// JSON files
// ========================

// Reading: load_json(). Every write replaces a file in one piece, so reading needs no lock.
// Changing one file: open_locked_json() takes the lock and reads, write_locked_json() writes and releases it.
// Changing several files: take every lock first (open_locked_json() or open_file_lock()), write each file with
// write_json() and release the locks at the end.

// Reads a JSON file into an array. A missing or empty file counts as empty.
function load_json($json_file) {
    $content = @file_get_contents($json_file);
    return decode_stored_json($content === false ? '' : $content, $json_file);
}

// Decodes stored JSON into an array. A corrupt file is copied aside first, so a later write cannot destroy it.
function decode_stored_json($content, $json_file) {
    if (trim($content) === '')
        return [];

    $data = json_decode($content, true);

    if (is_array($data))
        return $data;

    @copy($json_file, "{$json_file}.corrupt");
    return [];
}

// Takes the lock of a JSON file and returns its content, null when the lock cannot be taken
function open_locked_json($json_file, &$handle) {
    $handle = open_file_lock($json_file);

    if (!$handle)
        return null;

    return load_json($json_file);
}

// Writes data as JSON in one piece, false keeps the previous content. The caller holds the lock of the file.
// The top level is always a JSON object. With $top_level_objects every array below it is stored as an object too.
// An empty one, or keys that look like a number, would turn into a JSON list otherwise.
function write_json($json_file, $data, $top_level_objects = true) {
    if ($top_level_objects)
        foreach ($data as $key => $value)
            if (is_array($value))
                $data[$key] = (object)$value;

    $json = json_encode((object)$data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

    if ($json === false)
        return false;

    return write_file_atomic($json_file, $json);
}

// Writes data as JSON and releases the lock taken by open_locked_json()
function write_locked_json($handle, $json_file, $data, $top_level_objects = true) {
    $is_written = write_json($json_file, $data, $top_level_objects);
    release_lock($handle);

    return $is_written;
}
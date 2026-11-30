<?
require_once __DIR__ . "/helper_basics.php";

$plugin = plugin_name;

// Define paths
$source_dir = "/boot/config/plugins/user.scripts";
$plugin_dir = "/boot/config/plugins/$plugin";
$export_dir = "/tmp/$plugin";

// The folder of this one export (its ZIP and, for the bash export, its .sh files), set once it is created
$work_dir = null;

// Ends the export with an error status and a JSON answer, the page reads its error text.
// The folder of a started export goes with it
function stop_export($status, $message) {
    global $work_dir;

    if ($work_dir !== null) {
        $quoted_work_dir = quote_shell_arg($work_dir);
        exec("rm -rf {$quoted_work_dir}");
    }

    http_response_code($status);
    send_error($message);
}

// The page only posts. Unraid checks the CSRF token of a POST, a link from another site cannot start an export.
if ($_SERVER['REQUEST_METHOD'] !== 'POST')
    stop_export(405, "Only POST requests are accepted.");

$type = get_post_text('type');

// Validate the type
$allowed_types = ["raw", "bash", "config", "categories"];
if (!in_array($type, $allowed_types, true))
    stop_export(400, "Invalid type. Allowed values are 'raw', 'bash', 'config', or 'categories'.");

// Function to ensure a directory exists
function ensure_directory_exists($dir, $error_message) {
    if (!is_dir($dir))
        stop_export(500, $error_message);
}

// Function to create a directory if it doesn't exist
function create_directory($dir, $error_message) {
    if (!is_dir($dir) && !mkdir($dir, 0755, true))
        stop_export(500, $error_message);
}

// Creates the folder of this export and returns the path of its ZIP.
// Every export gets a folder with a random name, two exports at the same time never share a file.
// The ZIP itself keeps the readable name with date and type, it is the name of the download
function create_export_zip_path() {
    global $export_dir, $type, $work_dir;

    create_directory($export_dir, "Failed to create export directory.");
    $folder = "{$export_dir}/export_" . bin2hex(random_bytes(8));
    create_directory($folder, "Failed to create the export folder.");
    $work_dir = $folder;

    $timestamp = date("Y_m_d_H_i_s");
    return "{$work_dir}/{$timestamp}_userscripts_{$type}.zip";
}

// Function to send a file to the browser
function send_file($file_path, $content_type) {
    if (!file_exists($file_path))
        stop_export(404, "File not found.");

    header("Content-Type: {$content_type}");
    header("Content-Disposition: attachment; filename=" . basename($file_path));
    header("Content-Length: " . filesize($file_path));
    readfile($file_path);
    exit;
}

// Adds every given file or folder into the target ZIP archive, files are added flat via -j (junk paths) since they are picked out of different script subfolders and should sit directly in the ZIP root, folders are added via -r (recursive) to preserve their internal structure
function create_zip($zip_file_path, $items_to_add, $source_dir) {
    chdir($source_dir); // Change to the source directory to ensure relative paths
    foreach ($items_to_add as $item) {
        if (file_exists($item[1])) {
            if ($item[0] === "file")
                $command = "zip -j " . quote_shell_arg($zip_file_path) . " " . quote_shell_arg($item[1]) . " 2>&1";  // Add files with -j (junk paths)
            elseif ($item[0] === "folder")
                $command = "zip -r " . quote_shell_arg($zip_file_path) . " " . quote_shell_arg($item[1]) . " 2>&1";  // Add folders with -r (recursive, preserve structure)

            // Execute the command
            exec($command, $output, $return_var);

            // Check if the command failed
            if ($return_var !== 0) {
                stop_export(500, "Failed to add item to the ZIP file: {$item[1]}");
            }
        }
    }
}

// Removes the folder of this export a minute after the download started, in a detached background process.
// The request does not wait for it. The export folder itself only goes once it is empty (rmdir fails otherwise),
// another export may still be running in it
function cleanup_after_download() {
    global $export_dir, $work_dir;

    $delete_delay = 60;
    $quoted_work_dir = quote_shell_arg($work_dir);
    $quoted_export_dir = quote_shell_arg($export_dir);
    $command = "(sleep {$delete_delay} && rm -rf {$quoted_work_dir} && rmdir {$quoted_export_dir}) > /dev/null 2>&1 &";

    // nohup and the trailing & detach the process, it keeps running after the answer was sent
    $quoted_command = quote_shell_arg($command);
    exec("nohup bash -c {$quoted_command} > /dev/null 2>&1 &");
}

// Process based on the type
switch ($type) {
    case "raw":
        // Ensure the source directory exists
        ensure_directory_exists($source_dir, "The 'user.scripts' directory does not exist. Please ensure the 'User Scripts' plugin is installed.");
        $zip_file_path = create_export_zip_path();

        // Raw mode: Add files and folders as-is
        $items_to_add = [
            ["file", "customSchedule.cron"],
            ["file", "schedule.json"],
            ["folder", "scripts"]
        ];
        create_zip($zip_file_path, $items_to_add, $source_dir);
        // Schedule cleanup in the background
        cleanup_after_download();
        // Send the ZIP file to the browser
        send_file($zip_file_path, "application/zip");
        break;

    case "bash":
        // Ensure the source directory exists
        ensure_directory_exists($source_dir, "The 'user.scripts' directory does not exist. Please ensure the 'User Scripts' plugin is installed.");

        $zip_file_path = create_export_zip_path();

        // The .sh files are written into the folder of this export
        $temp_dir = "{$work_dir}/scripts";
        create_directory($temp_dir, "Failed to create temporary directory.");

        // Bash mode: Process scripts and create .sh files
        $scripts_dir = "{$source_dir}/scripts";
        if (is_dir($scripts_dir) && is_readable($scripts_dir)) {
            $script_folders = new DirectoryIterator($scripts_dir);
            foreach ($script_folders as $folder) {
                if ($folder->isDir() && !$folder->isDot()) {
                    $folder_path = $folder->getPathname();
                    $name_file = "{$folder_path}/name";
                    $script_file = "{$folder_path}/script";

                    if (file_exists($name_file) && file_exists($script_file)) {
                        // Read the name and script content
                        $script_name = trim(file_get_contents($name_file));
                        $script_content = file_get_contents($script_file);
                        // The name only becomes a file name: a slash, a backslash or a control character could lead the
                        // file out of the temporary folder or break it, every one of them becomes an underscore.
                        // Spaces become underscores as well, the name is cut to 50 characters.
                        $script_name = preg_replace('/[\/\\\\\x00-\x1f ]/', '_', $script_name);
                        $script_name = mb_substr($script_name, 0, 50, 'UTF-8');

                        // A name of only dots would address the folder itself or the one above it
                        if (trim($script_name, '.') === '')
                            $script_name = 'script';

                        // Generate a unique filename
                        $sh_filename = "{$script_name}.sh";
                        $sh_file_path = "{$temp_dir}/{$sh_filename}";

                        // Two different scripts can end up with the same shortened, underscored name, microtime() is appended on a collision to keep every .sh file from a different script folder
                        while (file_exists($sh_file_path)) {
                            $sh_filename = "{$script_name}_" . microtime(true) . ".sh"; // Add microtime to ensure uniqueness
                            $sh_file_path = "{$temp_dir}/{$sh_filename}";
                        }

                        // Create the .sh file
                        if (file_put_contents($sh_file_path, $script_content) === false) {
                            stop_export(500, "Failed to create .sh file: {$sh_filename}");
                        }
                    }
                }
            }
        } else {
            stop_export(500, "The 'scripts' directory is not accessible.");
        }

        // Create the ZIP file using the `zip` command
        $command = "zip -rj " . quote_shell_arg($zip_file_path) . " " . quote_shell_arg($temp_dir) . " 2>&1";
        exec($command, $output, $return_var);

        // Check if the ZIP file was created successfully
        if ($return_var !== 0 || !file_exists($zip_file_path)) {
            stop_export(500, "Failed to create the ZIP file.");
        }
        // Schedule cleanup in the background
        cleanup_after_download();
        // Send the ZIP file to the browser
        send_file($zip_file_path, "application/zip");
        break;

    case "config":
        // Config mode: Download the config file directly
        $config_file = "{$plugin_dir}/{$plugin}.cfg";
        send_file($config_file, "application/octet-stream");
        break;

    case "categories":
        // Categories mode: Download the categories file directly
        if (!file_exists(categories_file))
            stop_export(404, "File not found.");

        send_file(categories_file, "application/json");
        break;
}
<?
// Endpoint of the Miscellaneous tab (js/settings_page.js): resetting the plugin data, deleting the temporary folder of
// User Scripts and the empty description files, and finding script names that do not match or exist twice

require_once __DIR__ . '/helper_basics.php';

// The page only posts. Unraid checks the CSRF token of a POST, a plain link from another site could not trigger this
if ($_SERVER['REQUEST_METHOD'] !== 'POST')
    send_error('Only POST requests are accepted.');

switch (get_post_text('action')) {
    case 'reset_plugin_data':
        send_json(handle_reset_plugin_data());

    case 'delete_temp_folder':
        send_json(handle_delete_temp_folder());

    case 'delete_empty_descriptions':
        send_json(handle_delete_empty_descriptions());

    case 'find_mismatched_names':
        send_json(handle_find_mismatched_names());

    case 'find_duplicate_names':
        send_json(handle_find_duplicate_names());

    default:
        send_error('Unknown action.');
}

// Deletes the settings file or the categories file, the plugin starts with its defaults again.
// A file that does not exist is no error, the answer then carries a warning.
function handle_reset_plugin_data() {
    $target_files = ['config' => cfg_file, 'categories' => categories_file];
    $type = get_post_text('type');

    if (!isset($target_files[$type]))
        return ['success' => false, 'error' => 'Invalid type specified.'];

    $target_file = $target_files[$type];

    if (!file_exists($target_file))
        return ['success' => true, 'warning' => 'File does not exist, nothing to delete.'];

    if (!unlink($target_file))
        return ['success' => false, 'error' => 'Failed to remove file.'];

    return ['success' => true];
}

// Deletes the temporary folder of User Scripts, but only while no script runs or waits in it
function handle_delete_temp_folder() {
    foreach (['running', 'finished'] as $subfolder) {
        $subfolder_path = userscripts_temp_dir . "/{$subfolder}";

        // scandir() always lists . and .., more entries mean a script is in there
        if (is_dir($subfolder_path) && count(scandir($subfolder_path)) > 2)
            return ['success' => false, 'error' => "Cannot delete folder. Files exist in '{$subfolder}' directory."];
    }

    if (!is_dir(userscripts_temp_dir))
        return ['success' => false, 'error' => 'Directory does not exist.'];

    $quoted_dir = quote_shell_arg(userscripts_temp_dir);
    exec("rm -rf {$quoted_dir}");

    if (file_exists(userscripts_temp_dir))
        return ['success' => false, 'error' => 'Failed to delete directory.'];

    return ['success' => true];
}

// Deletes every description file that only holds the placeholder text User Scripts writes for a new script
function handle_delete_empty_descriptions() {
    $placeholder = 'No description<br>(/boot/config/plugins/user.scripts/scripts/';
    $deleted_files = [];

    foreach (list_script_folders() as $folder_name => $folder_path) {
        $description_file = "{$folder_path}/description";

        if (!file_exists($description_file))
            continue;

        $description = trim((string)file_get_contents($description_file));

        if (strpos($description, $placeholder) === 0 && unlink($description_file))
            $deleted_files[] = "{$folder_name}/description";
    }

    return ['success' => true, 'deleted_files' => $deleted_files];
}

// Lists the script folders whose name differs from the name inside their "name" file
function handle_find_mismatched_names() {
    $not_matching = [];

    foreach (list_script_folders() as $folder_name => $folder_path) {
        $name_file = "{$folder_path}/name";

        if (!file_exists($name_file)) {
            $not_matching[] = ['old_name' => $folder_name, 'new_name' => "No 'name' file found"];
            continue;
        }

        // Several spaces in a row count as one, like User Scripts shows the name
        $script_name = preg_replace('/\s+/', ' ', trim((string)file_get_contents($name_file)));

        if ((string)$folder_name !== $script_name)
            $not_matching[] = ['old_name' => $folder_name, 'new_name' => $script_name];
    }

    return ['success' => true, 'not_matching' => $not_matching];
}

// Lists every script name that more than one script folder uses, as name => folders
function handle_find_duplicate_names() {
    $folders_by_name = [];

    foreach (list_script_folders() as $folder_name => $folder_path) {
        $name_file = "{$folder_path}/name";

        if (!file_exists($name_file))
            continue;

        // Several spaces in a row count as one, like User Scripts shows the name
        $script_name = preg_replace('/\s+/', ' ', trim((string)file_get_contents($name_file)));
        $folders_by_name[$script_name][] = (string)$folder_name;
    }

    $duplicates = [];

    foreach ($folders_by_name as $script_name => $folder_names)
        if (count($folder_names) > 1)
            $duplicates[$script_name] = $folder_names;

    return ['success' => true, 'duplicates' => $duplicates];
}
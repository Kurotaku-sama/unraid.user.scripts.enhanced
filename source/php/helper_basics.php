<?
// Basics of every endpoint of the plugin: paths, reading a request, answers to the page, shell values and the script
// folders of User Scripts

// ========================
// Paths
// ========================

// The name of the plugin as Unraid knows it. It is never taken from a request, so no path can be steered from outside.
// PHP cannot interpolate constants into strings, constant expressions join them with a dot instead
const plugin_name = 'user.scripts.enhanced';

// Settings and categories of the plugin on the boot drive
const config_dir = '/boot/config/plugins/' . plugin_name;
const cfg_file = config_dir . '/' . plugin_name . '.cfg';
const categories_file = config_dir . '/categories.json';

// The scripts of User Scripts and its folder of running and finished scripts in RAM
const userscripts_dir = '/boot/config/plugins/user.scripts/scripts';
const userscripts_temp_dir = '/tmp/user.scripts';

// ========================
// Requests of the page
// ========================

// Reads a posted value as text.
// Anything that is not a plain value (an array from a crafted request) counts as missing
function get_post_text($key, $default = '') {
    $value = $_POST[$key] ?? $default;
    return is_scalar($value) ? (string)$value : $default;
}

// Ends a web request with a JSON answer. Broken UTF-8 (e.g. in a script name) is replaced instead of failing.
function send_json($response) {
    header('Content-Type: application/json');
    echo json_encode($response, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

// Ends a web request with a failure
function send_error($message) {
    send_json(['success' => false, 'error' => $message]);
}

// ========================
// Shell values
// ========================

// Quotes a value as one literal shell word.
// escapeshellarg() is not used because it drops non ASCII characters (e.g. umlauts in script names) under PHP 8's
// default locale.
function quote_shell_arg($value) {
    $escaped_value = str_replace("'", "'\\''", (string)$value);
    return "'{$escaped_value}'";
}

// ========================
// Script folders
// ========================

// Lists every script folder of User Scripts as folder name => path, empty when the folder cannot be read
function list_script_folders() {
    $folders = [];

    foreach (@scandir(userscripts_dir) ?: [] as $folder_name) {
        $folder_path = userscripts_dir . "/{$folder_name}";

        if ($folder_name === '.' || $folder_name === '..' || !is_dir($folder_path))
            continue;

        $folders[$folder_name] = $folder_path;
    }

    return $folders;
}
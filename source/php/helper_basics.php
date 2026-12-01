<?
// Basics of every endpoint of the plugin: paths, reading a request, answers to the page, shell values and the script
// folders of User Scripts

// Locks, writing a file in one piece and JSON files, the same file in every plugin of the author.
// Every file of the plugin requires helper_basics.php and gets these functions with it.
require_once __DIR__ . '/defaults/helper_files.php';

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

// ========================
// Categories
// ========================

// Every field of a category in the order it is stored.
// "type" says how a value is checked, validate_categories.php repairs a missing or invalid value with "default".
const category_schema = [
    'id' => ['type' => 'id', 'default' => null],
    'name' => ['type' => 'string', 'default' => ''],
    'order' => ['type' => 'int', 'default' => 0],
    'expanded' => ['type' => 'bool', 'default' => false],
    'view_mode' => ['type' => 'enum', 'default' => 'list', 'values' => ['list', 'panel']],
    'subcategory_position' => ['type' => 'enum', 'default' => 'default', 'values' => ['default', 'above', 'below']],
    'scripts' => ['type' => 'string_array', 'default' => []],
    'custom_class' => ['type' => 'string', 'default' => ''],
    'subcategories' => ['type' => 'subcategories', 'default' => []],
];

// Deepest nesting a saved tree may have, the highest choice of the setting Maximum subcategory depth.
// The setting itself is not used, lowering it must not lock out a deeper tree that already exists.
const max_category_tree_depth = 10;

// Largest categories text the page may send, far above any real tree
const max_categories_size = 1048576;

// Checks a category list sent by the page against category_schema. Returns an error message or null.
// $seen_ids collects every id of the tree, each id may appear only once.
function validate_category_list($list, &$seen_ids, $depth = 1) {
    // A JSON list decodes to an array with the keys 0, 1, 2 and so on, a JSON object would have other keys
    if (!is_array($list) || ($list && array_keys($list) !== range(0, count($list) - 1)))
        return 'The categories must be a list.';

    if ($list && $depth > max_category_tree_depth)
        return 'The categories are nested too deep.';

    foreach ($list as $category) {
        if (!is_array($category))
            return 'A category must be an object.';

        // Both directions: no field of the schema is missing and no unknown field is added
        if (array_diff_key($category, category_schema) || array_diff_key(category_schema, $category))
            return 'A category has missing or unknown fields.';

        foreach (category_schema as $key => $definition) {
            $value = $category[$key];

            switch ($definition['type']) {
                case 'id':
                    if (!is_string($value) || !ctype_digit($value) || isset($seen_ids[$value]))
                        return 'A category has an invalid or duplicate id.';

                    $seen_ids[$value] = true;
                    break;

                case 'string':
                    if (!is_string($value))
                        return "The field {$key} of a category must be text.";
                    break;

                case 'int':
                    if (!is_int($value))
                        return "The field {$key} of a category must be a whole number.";
                    break;

                case 'bool':
                    if (!is_bool($value))
                        return "The field {$key} of a category must be true or false.";
                    break;

                case 'enum':
                    if (!in_array($value, $definition['values'], true))
                        return "The field {$key} of a category has an invalid value.";
                    break;

                case 'string_array':
                    if (!is_array($value))
                        return "The field {$key} of a category must be a list.";

                    foreach ($value as $entry)
                        if (!is_string($entry))
                            return "The field {$key} of a category may only hold text.";
                    break;

                case 'subcategories':
                    $error = validate_category_list($value, $seen_ids, $depth + 1);

                    if ($error !== null)
                        return $error;
                    break;
            }
        }
    }

    return null;
}
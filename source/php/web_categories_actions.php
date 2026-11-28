<?
// Endpoint of the categories (js/data_persistence.js): loading and saving categories.json

require_once __DIR__ . '/helper_basics.php';

// The page only posts. Unraid checks the CSRF token of a POST, a plain link from another site could not trigger this
if ($_SERVER['REQUEST_METHOD'] !== 'POST')
    send_error('Only POST requests are accepted.');

switch (get_post_text('action')) {
    case 'load_categories':
        send_json(handle_load_categories());

    case 'save_categories':
        send_json(handle_save_categories());

    default:
        send_error('Unknown action.');
}

// Returns the stored categories. A file that is no valid JSON is renamed to <timestamp>-categories.json instead of
// deleted, so its content can still be recovered, and the plugin starts with no categories.
function handle_load_categories() {
    if (!is_dir(config_dir) && !mkdir(config_dir, 0755, true))
        return ['success' => false, 'error' => 'Failed to create plugin directory.'];

    $warning = '';

    if (file_exists(categories_file)) {
        $categories = json_decode((string)file_get_contents(categories_file), true);

        if (is_array($categories))
            return ['success' => true, 'categories' => $categories];

        $backup_file = config_dir . '/' . time() . '-categories.json';

        if (!rename(categories_file, $backup_file))
            return ['success' => false, 'error' => 'Failed to create backup of invalid file.'];

        $warning = "Invalid JSON detected. Original file backed up to: {$backup_file}";
    }

    // A fresh install or a file that was just backed up starts with an empty list
    if (file_put_contents(categories_file, json_encode([], JSON_PRETTY_PRINT)) === false)
        return ['success' => false, 'error' => 'Failed to create new categories file.'];

    return ['success' => true, 'categories' => [], 'warning' => $warning];
}

// Stores the categories the page sends as JSON text
function handle_save_categories() {
    if (!is_dir(config_dir) && !mkdir(config_dir, 0755, true))
        return ['success' => false, 'error' => 'Failed to create plugin directory.'];

    $categories = json_decode(get_post_text('categories'), true);

    if (!is_array($categories))
        return ['success' => false, 'error' => 'Invalid data received.'];

    $json = json_encode($categories, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

    if ($json === false || file_put_contents(categories_file, $json) === false)
        return ['success' => false, 'error' => 'Failed to save the categories.'];

    return ['success' => true];
}
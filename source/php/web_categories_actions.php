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

// Returns the stored categories and their revision, the hash of the file content.
// A file that is no valid JSON is copied to <timestamp>-categories.json instead of deleted, so its content can still
// be recovered, and the plugin starts with no categories.
function handle_load_categories() {
    if (!is_dir(config_dir) && !mkdir(config_dir, 0755, true))
        return ['success' => false, 'error' => 'Failed to create plugin directory.'];

    // The lock keeps a save from replacing the file between reading and repairing it
    // The handle is kept, the lock lasts as long as it exists
    $lock = open_file_lock(categories_file);

    if (!$lock)
        return ['success' => false, 'error' => 'Failed to lock the categories file.'];

    $content = (string)@file_get_contents(categories_file);

    // A new or empty file holds no categories yet
    if (trim($content) === '')
        return ['success' => true, 'categories' => [], 'revision' => sha1($content)];

    $categories = json_decode($content, true);

    if (is_array($categories))
        return ['success' => true, 'categories' => $categories, 'revision' => sha1($content)];

    $backup_file = config_dir . '/' . time() . '-categories.json';

    if (!copy(categories_file, $backup_file))
        return ['success' => false, 'error' => 'Failed to create backup of invalid file.'];

    $empty_content = '[]';

    if (!write_file_atomic(categories_file, $empty_content))
        return ['success' => false, 'error' => 'Failed to create new categories file.'];

    return [
        'success' => true,
        'categories' => [],
        'revision' => sha1($empty_content),
        'warning' => "Invalid JSON detected. Original file backed up to: {$backup_file}",
    ];
}

// Stores the categories the page sends as JSON text and returns the new revision.
// The page also sends the revision it last loaded or saved. A different revision means another tab or browser saved
// in between, storing this tree would silently overwrite those changes.
function handle_save_categories() {
    $categories_text = get_post_text('categories');

    if (strlen($categories_text) > max_categories_size)
        return ['success' => false, 'error' => 'The categories are too large.'];

    $categories = json_decode($categories_text, true);
    $seen_ids = [];
    $error = validate_category_list($categories, $seen_ids);

    if ($error !== null)
        return ['success' => false, 'error' => $error];

    if (!is_dir(config_dir) && !mkdir(config_dir, 0755, true))
        return ['success' => false, 'error' => 'Failed to create plugin directory.'];

    // The revision is compared and the file written under one lock, no other save can slip in between
    // The handle is kept, the lock lasts as long as it exists
    $lock = open_file_lock(categories_file);

    if (!$lock)
        return ['success' => false, 'error' => 'Failed to lock the categories file.'];

    if (sha1((string)@file_get_contents(categories_file)) !== get_post_text('revision'))
        return [
            'success' => false,
            'conflict' => true,
            'error' => 'The categories were changed in another browser tab or window.',
        ];

    $json = json_encode($categories, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

    if ($json === false || !write_file_atomic(categories_file, $json))
        return ['success' => false, 'error' => 'Failed to save the categories.'];

    return ['success' => true, 'revision' => sha1($json)];
}
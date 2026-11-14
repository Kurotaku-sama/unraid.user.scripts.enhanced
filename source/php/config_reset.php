<?
$plugin = "user.scripts.enhanced";

// Changes data, so only POST requests are answered: Unraid checks their CSRF token, a plain link (GET) from another
// site could otherwise trigger this while someone is logged in
if ($_SERVER['REQUEST_METHOD'] !== 'POST')
    die(json_encode(["error" => "Only POST requests are accepted."]));

// Check if type is provided
if (!isset($_POST['type']))
    die(json_encode(["error" => "Type is missing."]));
$type = $_POST['type'];

// Determine file path based on type
switch ($type) {
    case 'categories':
        $target_path = "/boot/config/plugins/$plugin/categories.json";
        break;
    case 'config':
        $target_path = "/boot/config/plugins/$plugin/$plugin.cfg";
        break;
    default:
        die(json_encode(["error" => "Invalid type specified."]));
}

// Delete target file if it exists
if (file_exists($target_path)) {
    if (!unlink($target_path))
        die(json_encode(["error" => "Failed to remove file."]));
    die(json_encode(["success" => "File successfully deleted."]));
} else
    die(json_encode(["warning" => "File does not exist, nothing to delete."]));
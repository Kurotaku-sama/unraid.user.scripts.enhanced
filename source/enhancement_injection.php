<?
$plugin = "user.scripts.enhanced";
$cfg_use = parse_plugin_cfg($plugin);

require_once "/usr/local/emhttp/plugins/{$plugin}/php/defaults/helper_settings_page.php";

// Prevent execution if user disabled the plugin
if ($cfg_use['enabled'] == "no")
    return;

// Build processed config array, overriding the special cases before JS output
$cfg_use['view_mode_highlighting'] = explode(",", $cfg_use['view_mode_highlighting']);
$cfg_use['disabled_limits'] = explode(",", $cfg_use['disabled_limits']);
$cfg_use['uncategorized_name'] = cfg_base64_decode($cfg_use['uncategorized_name']);
$cfg_use['custom_css'] = cfg_base64_decode($cfg_use['custom_css']);
?>

<script>
const plugin = "<?=$plugin?>";
const plugin_name = "User Scripts Enhanced";
const plugin_support_url = "https://forums.unraid.net/topic/191294-plugin-user-scripts-enhanced/";
const plugin_github_url = "https://github.com/Kurotaku-sama/unraid.user.scripts.enhanced";
const cfg_use = <?=json_encode($cfg_use)?>; // Expose the PHP config as a JS object

// White and azure are the light themes of Unraid
const is_dark_theme = <?=json_encode(!in_array($display["theme"], ['white', 'azure'], true))?>;
</script>

<link type="text/css" rel="stylesheet" href="<?=autov("/plugins/$plugin/styles/defaults/unraid_overrides.css")?>">
<link type="text/css" rel="stylesheet" href="<?=autov("/plugins/$plugin/styles/defaults/about.css")?>">
<link type="text/css" rel="stylesheet" href="<?=autov("/plugins/$plugin/styles/page_userscripts.css")?>">
<link type="text/css" rel="stylesheet" href="<?=autov("/plugins/$plugin/styles/defaults/swal.css")?>">

<? $js_dir = "/plugins/$plugin/js"; ?>
<script src="<?=autov("$js_dir/defaults/about.js")?>"></script>
<script src="<?=autov("$js_dir/defaults/helpers.js")?>"></script>
<script src="<?=autov("$js_dir/defaults/swal.js")?>" type="module"></script>
<script src="<?=autov("$js_dir/category_controls.js")?>"></script>
<script src="<?=autov("$js_dir/category_order_dialog.js")?>"></script>
<script src="<?=autov("$js_dir/category_settings_dialog.js")?>"></script>
<script src="<?=autov("$js_dir/data_persistence.js")?>"></script>
<script src="<?=autov("$js_dir/fixes.js")?>"></script>
<script src="<?=autov("$js_dir/helper.js")?>"></script>
<script src="<?=autov("$js_dir/management_category.js")?>"></script>
<script src="<?=autov("$js_dir/management_scripts.js")?>"></script>
<script src="<?=autov("$js_dir/search_function.js")?>"></script>
<script src="<?=autov("$js_dir/ui_components.js")?>"></script>
<script src="<?=autov("$js_dir/validations.js")?>"></script>
<script src="<?=autov("$js_dir/visibility.js")?>"></script>

<script src="<?=autov("/plugins/$plugin/vendor/sortable/Sortable.min.js")?>"></script>

<!-- main.js starts the page setup right away and calls into the other files, so it always loads last -->
<script src="<?=autov("$js_dir/main.js")?>"></script>
// ========================
// UI Components
// ========================

// Inserts the "Add New Category" button right after the reference button, clicking it opens the add category dialog for a new top level category
function add_category_button(reference_button) {
    const html = `<input type="button" id="add-category" value="Add New Category" onclick="add_category();">`;
    reference_button.insertAdjacentHTML("afterend", html);
}

// Inserts the "Change Order" button right after the reference button, clicking it opens the drag and drop category order dialog
function add_change_order_button(reference_button) {
    const html = `<input type="button" id="change-category-order" value="Change Order" onclick="open_change_order_dialog();">`;
    reference_button.insertAdjacentHTML("afterend", html);
}

// Inserts the "Settings" button right after the reference button and wires up its click behavior manually instead of via onclick, since a plain left click and a middle click need to trigger different navigation behavior
function add_settings_button(reference_button) {
    const html = `<input type="button" id="open-settings" value="Settings">`;
    reference_button.insertAdjacentHTML("afterend", html);
    bind_click_navigation("#open-settings", "/Settings/UserscriptsEnhanced");
}

// Inserts the search input field into the shared wrapper above the categories, only when the search feature is enabled in the plugin settings
function add_search_input() {
    if (cfg_use['enable_search'] === "yes") {
        const container = document.getElementById("search_about_wrapper");
        const html_search_input_field = `
            <div class="search-wrapper category-search-wrapper">
                <b class="icon-u-search system search-icon"></b>
                <input type="text" id="category-search-input" class="category-search-input" placeholder="Search">
            </div>
        `;
        container.insertAdjacentHTML("afterbegin", html_search_input_field);
        document.getElementById("category-search-input")?.addEventListener("input", e => search_script(e.target.value));
    }
}

// Inserts both "About U.S.E" and "About U.S." buttons into the shared wrapper above the search input, native credits popup gets its own rebuilt dialog instead of relying on the original plugin's tooltip
function add_about_buttons() {
    const html = `
        <div class="about-wrapper">
            <input type="button" class="about-button" value="About U.S.E" onclick="about_plugin();">
            <input type="button" class="about-button" value="About U.S" onclick="open_credits();">
        </div>
    `;

    document.getElementById("search_about_wrapper").insertAdjacentHTML("beforeend", html.trim());
}

// Creates and inserts a native styled "What Is Cron" button directly next to the "How To Add Scripts" button, only when the setting is enabled, replacing the previous plain link approach entirely
function add_cron_button() {
    if (cfg_use['hide_what_is_cron'] === "yes") return;

    const how_to_add_scripts_container = content.querySelector(":scope > center:first-of-type");
    if (!how_to_add_scripts_container) return;

    const html = `<input type="button" id="cron-info-button" value="What Is Cron" onclick="open_cron_info();">`;
    how_to_add_scripts_container.insertAdjacentHTML("beforeend", html);
}
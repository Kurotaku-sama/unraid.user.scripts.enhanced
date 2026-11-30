// ========================
// Category Settings Dialog
// ========================

// Opens the settings dialog for a category, containing renaming, expanded state, view mode, subcategory position, script assignment via drag and drop, subcategory creation, advanced options and deletion
async function open_category_settings(category) {
    const category_scripts = get_userscripts_category(category);
    const uncategorized_scripts = get_userscripts_uncategorized();

    const html_category_scripts = category_scripts.map(script => build_script_item_html(script.id, script.name)).join("");
    const html_uncategorized_scripts = uncategorized_scripts.map(script => build_script_item_html(script.id, script.name)).join("");
    const uncategorized_name = escape_html(cfg_use['uncategorized_name']);

    const safe_name = escape_html(category.name);
    const safe_custom_class = escape_html(category.custom_class || "");

    // Both character limits can be disabled via the plugin settings, an empty attribute string simply omits the maxlength restriction from the input field entirely
    const name_maxlength_attr = cfg_use['disabled_limits'].includes("category_name_length") ? "" : 'maxlength="40"';
    const class_maxlength_attr = cfg_use['disabled_limits'].includes("custom_class_length") ? "" : 'maxlength="40"';

    // Subcategory creation and the position selector are only offered if this category has not already reached the configured maximum nesting depth
    const current_depth = get_category_depth(category.id);
    const can_have_subcategories = current_depth < max_category_depth;

    // Category name input
    const html_category_name = `
            <div class="setting-row">
                <div class="setting-label">Category Name:</div>
                <div class="setting-value"><input type="text" id="category-settings-name-input" ${name_maxlength_attr} value="${safe_name}"></div>
            </div>`;

    // Default expanded state
    const html_expanded = `
            <div class="setting-row">
                <div class="setting-label">Expanded by default:</div>
                <div class="setting-value">
                    <select id="category-settings-expanded-select" class="narrow">
                        <option value="no" ${category.expanded === "no" ? "selected" : ""}>No</option>
                        <option value="yes" ${category.expanded === "yes" ? "selected" : ""}>Yes</option>
                    </select>
                </div>
            </div>`;

    // Category view mode
    const html_view_mode = `
            <div class="setting-row">
                <div class="setting-label">View Mode:</div>
                <div class="setting-value">
                    <select id="category-settings-viewmode-select" class="narrow">
                        <option value="list" ${category.view_mode === "list" ? "selected" : ""}>List</option>
                        <option value="panel" ${category.view_mode === "panel" ? "selected" : ""}>Panel</option>
                    </select>
                </div>
            </div>`;

    // Subcategory position selector
    const html_subcategory_position = can_have_subcategories ? `
            <div class="setting-row">
                <div class="setting-label">Subcategory Position:</div>
                <div class="setting-value">
                    <select id="category-settings-subposition-select">
                        <option value="default" ${category.subcategory_position === "default" ? "selected" : ""}>Default</option>
                        <option value="above" ${category.subcategory_position === "above" ? "selected" : ""}>Above Scripts</option>
                        <option value="below" ${category.subcategory_position === "below" ? "selected" : ""}>Below Scripts</option>
                    </select>
                </div>
            </div>` : "";

    // Script lists
    const html_scripts = `
            <div class="category-settings-scripts">
                <div class="category-settings-scripts-column-container">
                    <div class="category-settings-scripts-column-headline">Scripts in Category</div>
                    <div id="category-settings-category-scripts-list" class="category-settings-script-list">${html_category_scripts}</div>
                </div>
                <div class="category-settings-scripts-column-container">
                    <div class="category-settings-scripts-column-headline">${uncategorized_name}</div>
                    <div id="category-settings-uncategorized-scripts-list" class="category-settings-script-list">${html_uncategorized_scripts}</div>
                </div>
            </div>`;

    // Create subcategory button
    const html_create_subcategory = `
            <div class="category-settings-create-subcategory">
                <input type="button" id="category-settings-create-subcategory-button" value="Create Subcategory" ${can_have_subcategories ? "" : "disabled"}>
            </div>`;

    // Custom classes input
    const html_custom_classes = `
                    <div class="setting-row">
                        <div class="setting-label">Custom Classes:</div>
                        <div class="setting-value"><input type="text" id="category-settings-class-input" ${class_maxlength_attr} value="${safe_custom_class}"></div>
                    </div>`;

    // Advanced options section
    const html_advanced_options = `
            <div class="category-settings-advanced">
                <div class="category-settings-advanced-toggle">Advanced Options ▾</div>
                <div class="category-settings-advanced-content">
                    ${html_custom_classes}
                    <small class="category-settings-info">This classes are applied to the category container. You can add custom styling for it in the User Scripts Enhanced settings, for example to change the gradient color only for this category.</small>
                    <div class="category-settings-delete">
                        <input type="button" id="category-settings-delete-button" value="Delete Category">
                    </div>
                </div>
            </div>`;

    const html = `
        <div class="category-settings">
            ${html_category_name}
            ${html_expanded}
            ${html_view_mode}
            ${html_subcategory_position}
            ${html_scripts}
            ${html_create_subcategory}
            ${html_advanced_options}
        </div>
    `;

    // The dialog stays open until the save succeeds, the Sortable instances live exactly as long as the dialog
    const answer = await swal2.fire({
        title: "Category Settings",
        html: html,
        showCancelButton: true,
        confirmButtonText: "Save",
        cancelButtonText: "Cancel",
        // Two script lists side by side and the settings rows need more room than the usual 480 pixels
        width: 700,
        didOpen: () => bind_category_settings_events(category),
        didDestroy: destroy_script_sortables,
        preConfirm: () => save_category_settings(category)
    });

    if (answer.isConfirmed)
        toast2.fire({ title: "Category saved", icon: "success" });
}

// Sets up drag and drop and every control inside the open category settings dialog
function bind_category_settings_events(category) {
    const category_list = document.getElementById("category-settings-category-scripts-list");
    const uncategorized_list = document.getElementById("category-settings-uncategorized-scripts-list");
    initialize_script_sortables([category_list, uncategorized_list]);

    document.querySelector(".category-settings-advanced-toggle").addEventListener("click", event => {
        event.target.nextElementSibling.classList.toggle("expanded");
    });

    // Both buttons open their own dialog, which replaces this one
    document.getElementById("category-settings-delete-button").addEventListener("click", () => request_delete_category(category));
    document.getElementById("category-settings-create-subcategory-button")?.addEventListener("click", () => add_category(category.id));

    // Sanitizes the custom class input live while typing, since directly overwriting event.target.value resets the caret to the end of the field, the caret position is manually recalculated and restored based on how many characters were stripped out
    document.getElementById("category-settings-class-input").addEventListener("input", event => {
        // Caret position before sanitizing, this is where the browser had put it right after the keystroke or paste
        const cursor_position = event.target.selectionStart;
        // Length of the raw, not yet sanitized value, needed afterward to calculate exactly how many characters got removed
        const original_length = event.target.value.length;

        // Overwriting .value always moves the caret to the end of the field, this is why it has to be manually restored below
        event.target.value = sanitize_category_classes(event.target.value);

        const new_length = event.target.value.length;
        // How many characters were removed during sanitizing, subtracting this from the original caret position keeps the caret sitting right after the same character the user just typed instead of jumping to the end
        const removed_character_count = original_length - new_length;
        // Clamped to 0 as a safety net, e.g. pasting a large block of invalid characters entirely before the caret could otherwise push the calculated position below 0
        const new_cursor_position = Math.max(0, cursor_position - removed_character_count);

        event.target.setSelectionRange(new_cursor_position, new_cursor_position);
    });
}

// Applies all changes made in the category settings dialog, reverts them if saving fails
async function save_category_settings(category) {
    const name_input = document.getElementById("category-settings-name-input");
    const expanded_select = document.getElementById("category-settings-expanded-select");
    const viewmode_select = document.getElementById("category-settings-viewmode-select");
    const subposition_select = document.getElementById("category-settings-subposition-select");
    const class_input = document.getElementById("category-settings-class-input");
    const category_list = document.getElementById("category-settings-category-scripts-list");

    const original_name = category.name;
    const new_name = name_input.value.trim();
    const name_changed = new_name !== original_name;

    if (name_changed) {
        const siblings = get_category_siblings(category.id);
        const validated_name = validate_category_name(new_name, siblings, category);
        if (!validated_name)
            return false;
    }

    const category_element = get_category_element(category.id);
    // Reads the final script order and assignment straight out of the DOM, since SortableJS only ever moves the actual list items and never touches category.scripts directly
    const new_scripts = [...category_list.querySelectorAll(".category-settings-script-item")].map(item => item.dataset.scriptId);
    const new_custom_class = sanitize_category_classes(class_input.value);

    // Snapshot every field the dialog can change before touching the live category object, so it can be restored exactly as is if the server rejects the save
    const backup = {
        name: category.name,
        expanded: category.expanded,
        view_mode: category.view_mode,
        subcategory_position: category.subcategory_position,
        scripts: [...category.scripts],
        custom_class: category.custom_class
    };

    category.name = new_name;
    category.expanded = expanded_select.value;
    category.view_mode = viewmode_select.value;
    category.scripts = new_scripts;
    category.custom_class = new_custom_class;
    if (subposition_select)
        category.subcategory_position = subposition_select.value;

    const success = await perform_save();
    if (!success) {
        Object.assign(category, backup);
        return false;
    }

    // The category id never changes on rename, so only the displayed text needs updating, not any data-category attribute
    if (name_changed) {
        const header_text = category_element.querySelector(":scope > .category-header > .category-header-text");
        const display_name = cfg_use['capitalized'] === "yes" ? new_name.toUpperCase() : new_name;

        // HTML in names can be explicitly allowed via the plugin settings, textContent is used by default since it can never inject markup, innerHTML is only used once the user knowingly opted into raw HTML rendering
        if (header_text) {
            if (cfg_use['disabled_limits'].includes("render_html_in_category_names"))
                header_text.innerHTML = display_name;
            else
                header_text.textContent = display_name;
        }
    }

    // Split on whitespace and filter out empty strings, otherwise a class string with multiple consecutive spaces would produce empty entries and classList.add/remove would throw a DOMException
    if (backup.custom_class)
        category_element.classList.remove(...backup.custom_class.split(" ").filter(Boolean));
    if (new_custom_class)
        category_element.classList.add(...new_custom_class.split(" ").filter(Boolean));

    // Only a changed default opens or closes the category, a rename keeps a category the user just toggled as it is
    if (category.expanded !== backup.expanded)
        apply_expanded_state(category);

    apply_view_mode(category);
    apply_subcategory_position(category);
    organize_userscripts_category(category);
    update_uncategorized_visibility();

    return true;
}

// Opens a confirmation dialog before deleting a category, reopens the settings dialog if the deletion is canceled
// The dialog stays open until delete_category resolves, an error dialog from perform_save replaces it without a dismiss reason, so only a real dismissal reopens the settings
async function request_delete_category(category) {
    const answer = await swal2.fire({
        title: "Are you sure?",
        html: `Do you really want to delete the category "${escape_html(category.name)}"?<br>This will also delete all its subcategories.<br>This action cannot be undone!`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes",
        cancelButtonText: "No",
        preConfirm: () => delete_category(category)
    });

    if (answer.isConfirmed)
        toast2.fire({ title: "Category deleted", text: category.name, icon: "success" });
    else if (answer.dismiss)
        open_category_settings(category);
}
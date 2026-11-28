// ========================
// Data Persistence
// ========================

let can_save = true;
let is_saving = false;

// Revision of categories.json as this page last loaded or saved it.
// The server refuses a save with an older revision, then another tab or browser has saved in between.
let categories_revision = '';

// Central save entry point used by every feature that mutates the category tree, prevents overlapping saves
async function perform_save(categories_to_save) {
    // If another save is already running, wait until it finishes before starting this one
    while (is_saving)
        await new Promise(resolve => setTimeout(resolve, 100));

    if (can_save === false) {
        swal2.fire({ title: "Save not possible", text: "The categories had changed on another instance, reload the page to be able to save again!", icon: "error" });
        return false;
    }

    is_saving = true;

    try {
        // Use the passed categories or fall back to the global `categories` variable
        const answer = await post_action('web_categories_actions', {
            action: 'save_categories',
            categories: JSON.stringify(categories_to_save || categories),
            revision: categories_revision
        });

        // This page shows an outdated tree, every further save would overwrite the changes of the other tab
        if (answer.conflict) {
            can_save = false;
            // Not awaited, so a dialog that is waiting for this save can react to the false result right away
            show_conflict_dialog("The categories have been modified already. Reload the page otherwise you can't save.");
            return false;
        }

        if (!answer.success)
            throw new Error(answer.error);

        categories_revision = answer.revision;
        return true;
    } catch (error) {
        console.error("❌ Save error:", error);
        swal2.fire({ title: "Save Failed", text: get_error_message(error), icon: "error" });
        return false;
    } finally {
        is_saving = false;
    }
}

// Fetches the saved category tree from the server and normalizes its order field, returns both the resulting list and whether any level had to be corrected
// Also takes the revision every later save sends along, the caller decides whether a correction is saved
async function load_and_normalize_categories() {
    try {
        const answer = await post_action('web_categories_actions', { action: 'load_categories' });

        if (!answer.success)
            throw new Error(answer.error);

        categories_revision = answer.revision;

        // A corrupted file was backed up and replaced by an empty one, the person learns where the old one went
        if (answer.warning)
            swal2.fire({ title: "Warning", text: answer.warning, icon: "warning" });

        return normalize_category_level(Array.isArray(answer.categories) ? answer.categories : []);
    } catch (error) {
        // If the request was canceled by the browser → Do NOT display
        if (error.status === 0 && error.readyState === 0) {
            console.warn("⚠️ Load was aborted or interrupted by browser reload.");
            return { list: [], changed: false };
        }

        console.error("❌ Load error:", error);
        swal2.fire({ title: "Load Failed", text: get_error_message(error), icon: "error" });
        return { list: [], changed: false };
    }
}
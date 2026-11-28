$(function() {
    // Update Check
    if (typeof caPluginUpdateCheck === "function")
        caPluginUpdateCheck("user.scripts.enhanced.plg",{name:"User Scripts Enhanced"});

    // Turn View Mode Highlighing to multi select
    $("#view_mode_highlighting").dropdownchecklist({
        emptyText: "None",
        width: "auto",
    });

    // Turn Remove Limits to multi select
    $("#disabled_limits").dropdownchecklist({
        emptyText: "None",
        width: "auto",
    });

    // Every text area of the settings becomes an editor
    attach_settings_codemirror_editors();
});

// Triggers a file download for the given export type by fetching the PHP endpoint as a blob and simulating a click on a temporary hidden download link, since a plain navigation would just open the response in the browser tab instead of downloading it
function export_data(trigger, type) {
    run_button_action(trigger, async () => {
        try {
            // A POST with the CSRF token of the page, Unraid refuses a POST without it
            const response = await fetch(`/plugins/${plugin}/php/export.php`, {
                method: "POST",
                body: new URLSearchParams({ type: type, csrf_token: csrf_token })
            });

            // A failed export answers with an error status and a JSON text instead of the file
            if (!response.ok) {
                const answer = await response.json().catch(() => ({}));
                swal2.fire({ title: "Export Failed", text: answer.error || `HTTP ${response.status}`, icon: "error" });
                return;
            }

            const blob = await response.blob();

            // Creates a temporary local URL pointing to the downloaded blob data, this is what the hidden link actually points to
            const object_url = URL.createObjectURL(blob);

            // Extracts the filename the server generated from the Content-Disposition header, falls back to a generic name if the header is missing or malformed
            const filename = response.headers.get("Content-Disposition")?.split("filename=")[1] ?? `export_${type}`;
            document.body.insertAdjacentHTML("beforeend", `<a id="tmp-export-link" href="${object_url}" download="${filename}" style="display:none;"></a>`);
            document.getElementById("tmp-export-link").click();
            document.getElementById("tmp-export-link").remove();

            // Releases the temporary blob URL from memory now that the download has been triggered
            URL.revokeObjectURL(object_url);
        } catch (error) {
            console.error("❌ Export error:", error);
            swal2.fire({ title: "Export Failed", text: get_error_message(error), icon: "error" });
        }
    });
}

// Asks for confirmation before a destructive action, resolves to true only if the user confirms
async function confirmation_swal(title, html) {
    const answer = await swal2.fire({
        title: title,
        html: html,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes",
        cancelButtonText: "No"
    });
    return answer.isConfirmed;
}

// Shows a waiting dialog while a request runs, the next dialog replaces it
function loading_swal(title, text) {
    swal2.fire({
        title: title,
        text: text,
        icon: "info",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => swal2.showLoading()
    });
}

// Sends one action of the Miscellaneous tab and returns its answer, null after a failed request or a refused action,
// whose error dialog is already shown
async function post_settings_action(data) {
    try {
        const answer = await post_action('web_settings_page_actions', data);

        if (answer.success)
            return answer;

        swal2.fire({ title: "Error", text: answer.error || "Something went wrong.", icon: "error" });
    } catch (error) {
        show_request_error(error);
    }

    return null;
}

// Resets either the plugin configuration or the categories file back to their defaults on the server, after the user confirms the destructive action
function reset_plugin_data(trigger, type) {
    const questions = {
        config: "Do you really want to reset the configuration to default?<br>This action cannot be undone!",
        categories: "Do you really want to reset all categories?<br>This action cannot be undone!"
    };

    run_button_action(trigger, async () => {
        if (!await confirmation_swal("Are you sure?", questions[type]))
            return;

        const answer = await post_settings_action({ action: 'reset_plugin_data', type: type });
        if (!answer)
            return;

        if (answer.warning)
            swal2.fire({ title: "Warning", text: answer.warning, icon: "warning" });
        else
            toast2.fire({ title: "Reset", icon: "success" });
    });
}

// Deletes the temporary folder of User Scripts after the user confirms, the server refuses while a script is in it
function delete_tmp_userscripts(trigger) {
    run_button_action(trigger, async () => {
        if (!await confirmation_swal("Are you sure?", "Do you really want to delete the /tmp/user.scripts/ folder?<br>This action cannot be undone!"))
            return;

        if (await post_settings_action({ action: 'delete_temp_folder' }))
            toast2.fire({ title: "Folder deleted", icon: "success" });
    });
}

// Deletes the description files that only hold the placeholder text of User Scripts and lists them afterwards
function delete_description_files_without_description(trigger) {
    run_button_action(trigger, async () => {
        if (!await confirmation_swal("Are you sure?", "Do you really want to delete description files without description?<br>This action cannot be undone!"))
            return;

        loading_swal("Please wait...", "Deleting description files without description.");

        const answer = await post_settings_action({ action: 'delete_empty_descriptions' });
        if (!answer)
            return;

        // The file names stay plain text, swal.css keeps their line breaks
        if (answer.deleted_files.length > 0)
            swal2.fire({ title: "Success", text: `The following description files were deleted:\n\n${answer.deleted_files.join("\n")}`, icon: "success" });
        else
            swal2.fire({ title: "Info", text: "No description files without description were found.", icon: "info" });
    });
}

// Lists the script folders whose name does not match the name of their script
function get_not_matching_scriptnames(trigger) {
    run_button_action(trigger, async () => {
        loading_swal("Please wait...", "Checking for script folders that do not match their 'name' file.");

        const answer = await post_settings_action({ action: 'find_mismatched_names' });
        if (!answer)
            return;

        if (answer.not_matching.length === 0) {
            swal2.fire({ title: "No mismatches found", text: "All folder names correctly match their corresponding script names.", icon: "success" });
            return;
        }

        // One list item per folder, both names come from the file system and are escaped
        let items_html = '';

        for (const folder of answer.not_matching)
            items_html = `${items_html}<li>"${escape_html(folder.old_name)}" <span class="li-arrow">→</span> "${escape_html(folder.new_name)}"</li>`;

        swal2.fire({
            title: "Not Matching Script Names",
            html: `
                The following script folders do not match their 'name' file:<br><br>
                <ul id="ul-output"><li class="li-headline">Folder Name → Name of Script</li>${items_html}</ul>
            `,
            icon: "info"
        });
    });
}

// Lists every script name that several script folders use, with the folders below each name
function get_duplicate_scriptnames(trigger) {
    run_button_action(trigger, async () => {
        loading_swal("Please wait...", "Checking for duplicate script names.");

        const answer = await post_settings_action({ action: 'find_duplicate_names' });
        if (!answer)
            return;

        const duplicates = Object.entries(answer.duplicates);

        if (duplicates.length === 0) {
            swal2.fire({ title: "Duplicate Script Names", text: "No duplicate script names found.", icon: "info" });
            return;
        }

        // One inner list per name with every folder that uses it, names and folders come from the file system and are escaped
        let lists_html = '';

        for (const [script_name, folders] of duplicates) {
            let folders_html = '';

            for (const folder of folders)
                folders_html = `${folders_html}<li>&nbsp;- ${escape_html(folder)}</li>`;

            lists_html = `${lists_html}<ul><li class="li-headline">Name: ${escape_html(script_name)}</li>${folders_html}</ul>`;
        }

        swal2.fire({
            title: "Duplicate Script Names",
            html: `The following script names are duplicated:<br><br><ul id="ul-output">${lists_html}</ul>`,
            icon: "success"
        });
    });
}
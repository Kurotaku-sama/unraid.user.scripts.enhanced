// Helpers every plugin of the author uses: escaping, html insertion, requests, error dialogs, button actions,
// input filters, help icons, the CodeMirror editors of the Settings form and the cron check.
// Every plugin ships this exact file.
// It expects the globals plugin, is_dark_theme and swal2 of the page.

// ========================
// Text and HTML
// ========================

// Escapes html special characters to safely insert user-controlled text as html
function escape_html(value) {
    const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    };

    // Anything that is not a string (null, numbers) is converted first, so a missing value can never throw
    return String(value ?? '').replace(/[&<>"']/g, character => map[character]);
}

// Escapes a value for a single quoted js string inside an html attribute, e.g. onclick="do_thing('${value}')"
function escape_js_string(value) {
    // Backslash, quote and line breaks are escaped at the js level first, then html escaped
    // so the result also cannot break out of the surrounding attribute
    const js_escaped = String(value ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        // U+2028 and U+2029 end a line inside a js string literal just like a line break does
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');

    return escape_html(js_escaped);
}

// Replaces the content of an element with the given html, insertAdjacentHTML is the only way html gets inserted.
// The html is trimmed, so an element without content still matches :empty.
function replace_html(element, html) {
    element.textContent = '';
    element.insertAdjacentHTML('beforeend', html.trim());
}

// Shows a loading spinner in a list that has nothing rendered yet, an already filled list keeps
// its content while it reloads so open items and unsaved input stay visible
function show_list_loading(element, text) {
    if (element.children.length > 0) return;

    replace_html(element, `<div class="list-loading"><i class="fa fa-circle-o-notch fa-spin"></i><span>${escape_html(text)}</span></div>`);
}

// ========================
// Requests and Errors
// ========================

// Sends an action to one of the plugin's web endpoints (php/web_*_actions.php) and returns its parsed answer,
// web_file is the file name without .php, e.g. 'web_tool_list_actions'
async function post_action(web_file, data) {
    const response = await $.post(`/plugins/${plugin}/php/${web_file}.php`, data);
    // $.post returns the answer already parsed or as a raw JSON string
    return typeof response === 'string' ? JSON.parse(response) : response;
}

// Turns any error of a failed request into a readable text, jQuery rejects with a jqXHR that has no message
function get_error_message(error) {
    if (error?.message)
        return error.message;

    // Status 0 means the server could not be reached at all
    if (error?.status === 0)
        return 'The server could not be reached.';

    if (error?.status)
        return `HTTP ${error.status} ${error.statusText || ''}`.trim();

    return String(error);
}

// Shows the standard dialog for a request that failed on the network or server level
function show_request_error(error) {
    swal2.fire({ title: "Error", text: `Request failed: ${get_error_message(error)}`, icon: "error" });
}

// Shows a blocking reload prompt when another tab already changed or removed what this page shows
async function show_conflict_dialog(message) {
    const answer = await swal2.fire({
        title: "Conflict Detected",
        text: message || "This was changed in another browser tab or window.\nPlease reload the page.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Reload Page",
        cancelButtonText: "Cancel"
    });

    if (answer.isConfirmed)
        location.reload();
}

// ========================
// Fields
// ========================

// Runs the action of a button and keeps the button disabled while it runs and for at least a second, so quick repeated
// clicks cannot pile up requests
async function run_button_action(button, action) {
    button.disabled = true;

    try {
        await Promise.all([action(), new Promise(resolve => setTimeout(resolve, 1000))]);
    } finally {
        button.disabled = false;
    }
}

// Removes every character matching the pattern from an input as the user types or pastes, the cursor stays in place
function strip_input_characters(input_el, forbidden_pattern) {
    // The cursor ends up behind the part of the text before it that survives the filter.
    // Setting the value alone would send it to the end.
    const cursor_pos = input_el.value.slice(0, input_el.selectionStart).replace(forbidden_pattern, '').length;

    input_el.value = input_el.value.replace(forbidden_pattern, '');
    input_el.setSelectionRange(cursor_pos, cursor_pos);
}

// Builds the help icon placed behind the label of a setting: hovering shows a short explanation, clicking opens
// Help at the section that explains the setting in full, section_id is the id of that section's block
function build_help_icon_html(tooltip, section_id) {
    const section_title = find_help_block(section_id)?.title || 'Help';
    const title_text = `${tooltip}\n\nClick for more in Help, section "${section_title}".`;

    return `<i class="fa fa-question-circle field-help-icon" title="${escape_html(title_text)}" onclick="open_help('${escape_js_string(section_id)}')"></i>`;
}

// Turns every text area of the Settings form into a CodeMirror editor in the language of its data-mode,
// see render_textarea_field(). The editor grows with its lines, so it never scrolls inside.
function attach_settings_codemirror_editors() {
    for (const textarea of document.querySelectorAll('textarea.settings-code-editor')) {
        const editor = CodeMirror.fromTextArea(textarea, {
            lineNumbers: true,
            mode: textarea.dataset.mode,
            theme: is_dark_theme ? 'dracula' : 'default',
            lineWrapping: true,
            viewportMargin: Infinity
        });

        editor.setSize(null, 'auto');

        // The textarea always holds the current text and reports the change, so the form sends it like any other field
        editor.on('change', () => {
            editor.save();
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
        });

        // The Settings tab may be hidden while the page loads, the editor measures itself again once it becomes visible
        new ResizeObserver(() => editor.refresh()).observe(editor.getWrapperElement());
    }
}

// ========================
// Cron
// ========================

// The five fields of a cron time in their order, with the values each one accepts.
// Day of week takes 0 and 7 for Sunday.
const cron_field_limits = [
    { name: 'minute', min: 0, max: 59 },
    { name: 'hour', min: 0, max: 23 },
    { name: 'day of month', min: 1, max: 31 },
    { name: 'month', min: 1, max: 12 },
    { name: 'day of week', min: 0, max: 7 }
];

// Checks a cron time, returns why it is not valid or null when it is.
// It needs exactly five fields separated by one space, the cron of Unraid knows no seconds or years.
// A field is a comma list of parts. A part is "*", a number or a range "a-b".
// "*" and a range may end with a step "/n". Names (MON, JAN) and shortcuts (@daily) are not accepted.
// The same function exists in PHP under the same name, both give the same answers.
function validate_cron_expression(expression) {
    if (typeof expression !== 'string' || !/^\S+( \S+){4}$/.test(expression))
        return 'A cron time needs exactly five fields separated by a space, e.g. 0 4 * * *.';

    const fields = expression.split(' ');

    for (let index = 0; index < fields.length; index++) {
        const limits = cron_field_limits[index];
        const field_error = `Field ${index + 1} (${limits.name}) must be *, a number from ${limits.min} to ${limits.max}, a range like 1-5, a list like 1,15 or a step like */15.`;

        for (const part of fields[index].split(',')) {
            // Group 1 is "*", groups 2 and 3 are a number or a range, group 4 is the step
            const match = /^(?:(\*)|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part);

            if (!match)
                return field_error;

            const is_star = match[1] === '*';
            const has_range = match[3] !== undefined;
            const step = match[4] !== undefined ? parseInt(match[4], 10) : null;

            // A step only follows "*" or a range and lies between 1 and the largest value of the field
            if (step !== null && (!(is_star || has_range) || step < 1 || step > limits.max))
                return field_error;

            if (is_star)
                continue;

            // A range runs forward and stays inside the values of the field
            const start = parseInt(match[2], 10);
            const end = has_range ? parseInt(match[3], 10) : start;

            if (start < limits.min || end > limits.max || start > end)
                return field_error;
        }
    }

    return null;
}
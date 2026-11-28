<?
// The rows of a Settings form and the cfg values stored as base64. Every plugin of the author ships this exact file.
// Every field carries a fixed class (settings-select, settings-text-input, settings-number-input,
// settings-code-editor) that styles/defaults/unraid_overrides.css styles, $class adds further classes.
// Unraid runs its pages through a markdown parser that takes indented lines of a longer block for code,
// so every row is rendered by one PHP call in a single line of the page.

// One dropdown setting whose field name in the cfg file is also its id.
// It is narrow by default (Unraid's class narrow), an empty $class lets it take the full width.
function render_select_field($title, $id, $variable, $options = ["yes" => "Yes", "no" => "No"], $class = "narrow") {
    $options_html = build_select_options_html($options, $variable);
    $classes = trim("settings-select {$class}");

    echo "
    <dl>
        <dt>{$title}:</dt>
        <dd><select id=\"{$id}\" name=\"{$id}\" class=\"{$classes}\">{$options_html}</select></dd>
    </dl>";
}

// Builds dropdown options from value => label pairs and preselects $current_value.
// Both sides are compared as text, a numeric key like "3" is an integer in PHP.
function build_select_options_html($options, $current_value) {
    $html = '';

    foreach ($options as $value => $label) {
        $selected = (string)$value === (string)$current_value ? 'selected' : '';
        $html = "{$html}<option value=\"{$value}\" {$selected}>{$label}</option>";
    }

    return $html;
}

// One text setting of a single line. The stored value is escaped since it ends up inside an attribute.
// A $maxlength above 0 limits how many characters the field takes.
function render_text_field($title, $id, $variable, $placeholder = "", $maxlength = 0, $class = "") {
    $value = htmlspecialchars((string)$variable, ENT_QUOTES);
    $safe_placeholder = htmlspecialchars($placeholder, ENT_QUOTES);
    $maxlength_attr = $maxlength > 0 ? " maxlength=\"{$maxlength}\"" : '';
    $classes = trim("settings-text-input {$class}");

    echo "
    <dl>
        <dt>{$title}:</dt>
        <dd><input type=\"text\" id=\"{$id}\" name=\"{$id}\" value=\"{$value}\" placeholder=\"{$safe_placeholder}\"{$maxlength_attr} class=\"{$classes}\"></dd>
    </dl>";
}

// One number setting. The browser keeps the value between min and max, the pre save hook checks it again.
function render_number_field($title, $id, $variable, $min, $max, $class = "") {
    $value = (int)$variable;
    $classes = trim("settings-number-input {$class}");

    echo "
    <dl>
        <dt>{$title}:</dt>
        <dd><input type=\"number\" id=\"{$id}\" name=\"{$id}\" value=\"{$value}\" min=\"{$min}\" max=\"{$max}\" step=\"1\" class=\"{$classes}\"></dd>
    </dl>";
}

// One text setting of several lines.
// attach_settings_codemirror_editors() turns it into a CodeMirror editor in the language of $mode.
// The textarea keeps the value the form sends.
function render_textarea_field($title, $id, $variable, $mode = "text/plain", $class = "") {
    $value = htmlspecialchars((string)$variable, ENT_QUOTES);
    $classes = trim("settings-code-editor {$class}");

    echo "
    <dl>
        <dt>{$title}:</dt>
        <dd><textarea id=\"{$id}\" name=\"{$id}\" class=\"{$classes}\" data-mode=\"{$mode}\">{$value}</textarea></dd>
    </dl>";
}

// Decodes a cfg value stored as base64, a value that is no valid base64 is returned as it is
function cfg_base64_decode($value) {
    return (base64_encode(base64_decode($value, true)) === $value) ? base64_decode($value) : $value;
}
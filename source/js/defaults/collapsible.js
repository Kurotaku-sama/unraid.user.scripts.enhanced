// Opens and closes the collapsible elements of the page. Every plugin ships this exact file.
// The three kinds (with a header, without a header, preview) and their markup are described in
// styles/defaults/collapsible.css. The class expanded always means open.

// Opens or closes the collapsible element whose header was clicked, returns whether it is open now
function toggle_collapsible(header_el) {
    return header_el.closest('.collapsible').classList.toggle('expanded');
}

// Opens or closes a .collapsible or a .collapsible-body without a header.
// Without animation it changes at once, e.g. where a search opens many elements together.
function set_collapsible_open(element, is_open, animate = true) {
    if (animate) {
        element.classList.toggle('expanded', is_open);
        return;
    }

    element.classList.add('collapsible-instant');
    element.classList.toggle('expanded', is_open);

    // Reading the height applies the new state before the animation is allowed again
    void element.offsetHeight;
    element.classList.remove('collapsible-instant');
}

// Returns the height of the first rows of an element whose children wrap into rows, padding included.
// 0 means it has no more rows than that and needs no preview. The element is measured as it is shown right now.
function get_collapsible_preview_height(element, rows) {
    const element_rect = element.getBoundingClientRect();
    const row_bottoms = [];
    let row_top = null;

    // Children that share their top edge belong to the same row
    for (const child of element.children) {
        const child_rect = child.getBoundingClientRect();

        if (row_top === null || Math.abs(child_rect.top - row_top) > 2) {
            row_top = child_rect.top;
            row_bottoms.push(child_rect.bottom);
        } else
            row_bottoms[row_bottoms.length - 1] = Math.max(row_bottoms[row_bottoms.length - 1], child_rect.bottom);
    }

    if (rows < 1 || row_bottoms.length <= rows)
        return 0;

    const padding_bottom = parseFloat(getComputedStyle(element).paddingBottom) || 0;
    return Math.ceil(row_bottoms[rows - 1] - element_rect.top + padding_bottom);
}

// Opens a preview to its full height or closes it to its preview height.
// max-height cannot animate to or from none, so the real height is set for the time of the animation.
function set_collapsible_preview_open(element, is_open, animate = true) {
    if (!animate) {
        element.style.maxHeight = '';
        set_collapsible_open(element, is_open, false);
        return;
    }

    if (is_open) {
        element.style.maxHeight = `${element.scrollHeight}px`;
        element.classList.add('expanded');

        // Once open the explicit height goes again, so content added later is never cut
        setTimeout(() => {
            if (element.classList.contains('expanded'))
                element.style.maxHeight = '';
        }, 300);

        return;
    }

    // The current height is applied by a forced layout first, then it slides to the preview height of the CSS
    element.style.maxHeight = `${element.scrollHeight}px`;
    void element.offsetHeight;
    element.classList.remove('expanded');
    element.style.maxHeight = '';
}
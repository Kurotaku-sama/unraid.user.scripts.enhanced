// Shows the About dialog: author, links and how to support the project
function about_plugin() {
    const btn_paypal = `
        <a href="https://www.paypal.me/Kurotaku1337" target="_blank" rel="noopener" class="donation-button link-paypal">
            <img src="https://www.paypalobjects.com/webstatic/de_DE/i/de-pp-logo-200px.png" alt="PayPal" class="donation-icon" />
            <div class="donation-shine"></div>
        </a>
    `;

    const btn_ko_fi = `
        <a href="https://ko-fi.com/kurotaku1337" target="_blank" rel="noopener" class="donation-button link-kofi">
            <img src="https://storage.ko-fi.com/cdn/cup-border.png" alt="Ko-fi" class="donation-icon" />
            <span class="donation-text">Ko-fi</span>
            <div class="donation-shine"></div>
        </a>
    `;

    // The support link is a fixed value the page defines next to plugin_name (plugin_support_url), the line is left
    // out while it is empty
    const support_html = plugin_support_url
        ? `<em>For support or bug reports, check out the <a href="${plugin_support_url}" target="_blank" rel="noopener">Unraid forum thread</a>.</em><br>`
        : '';

    const html = `
        <strong>Author:</strong> Kurotaku<br>
        <strong>Homepage:</strong> <a href="https://kurotaku.dev" target="_blank" rel="noopener">kurotaku.dev</a><br><br>
        <strong>More Projects:</strong> <a href="https://github.com/Kurotaku-sama" target="_blank" rel="noopener">GitHub</a><br><br>
        <em>If you enjoy my work, please consider leaving a star!</em><br>
        ${support_html}<br>
        <b>Contact:</b> Discord: <strong>Kurotaku</strong><br><br>
        <b>If you like my work feel free to support me:</b>
        <div class="donation-wrapper">
            ${btn_paypal}
            ${btn_ko_fi}
        </div>
    `;

    swal({
        title: plugin_name,
        html: true,
        text: html,
        confirmButtonText: "Close",
        imageUrl: `/plugins/${plugin}/images/icon.png`,
        customClass: "swal-responsive-fix",
    });
}
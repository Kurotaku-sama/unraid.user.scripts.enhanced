// Shows the About dialog: author, links and how to support the project
function about_plugin() {
    const btn_paypal = `
        <a href="https://www.paypal.me/Kurotaku1337" target="_blank" rel="noopener" class="donation-button link-paypal">
            <img src="/plugins/${plugin}/images/paypal_logo.png" alt="PayPal" class="donation-icon" />
            <div class="donation-shine"></div>
        </a>
    `;

    const btn_ko_fi = `
        <a href="https://ko-fi.com/kurotaku1337" target="_blank" rel="noopener" class="donation-button link-kofi">
            <img src="/plugins/${plugin}/images/kofi_cup.png" alt="Ko-fi" class="donation-icon" />
            <span class="donation-text">Ko-fi</span>
            <div class="donation-shine"></div>
        </a>
    `;

    // Support runs through the forum thread (once it exists), GitHub and Discord
    const github_link = `<a href="${plugin_github_url}" target="_blank" rel="noopener">GitHub</a>`;
    const thread_link = `<a href="${plugin_support_url}" target="_blank" rel="noopener">Unraid forum thread</a>`;
    const support_links = plugin_support_url ? `the ${thread_link}, ${github_link}` : github_link;

    const html = `
        <strong>Author:</strong> Kurotaku<br>
        <strong>Homepage:</strong> <a href="https://kurotaku.dev" target="_blank" rel="noopener">kurotaku.dev</a><br><br>
        <strong>More Projects:</strong> <a href="https://github.com/Kurotaku-sama" target="_blank" rel="noopener">GitHub</a><br><br>
        <em>If you enjoy my work, please consider leaving a star!</em><br>
        <em>For support or bug reports, check out ${support_links} or contact me via Discord: <strong>Kurotaku</strong>.</em><br><br>
        <b>You can also support me here:</b>
        <div class="donation-wrapper">
            ${btn_paypal}
            ${btn_ko_fi}
        </div>
    `;

    swal2.fire({
        title: plugin_name,
        html,
        confirmButtonText: "Close",
        imageUrl: `/plugins/${plugin}/images/icon.png`
    });
}
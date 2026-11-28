# ![Plugin Icon](images/icon.png) User Scripts Enhanced Plugin for Unraid

User Scripts Enhanced is a UI enhancement plugin for the original "User Scripts" plugin by Andrew Zawadzki (Squid).
It provides additional features and improved interface for managing user scripts on your Unraid server.

**Important**: The original [User Scripts plugin](https://forums.unraid.net/topic/48286-plugin-ca-user-scripts/) must be installed!

<p align="center">
  <img src="images/screenshots/page_userscripts.png" alt="The User Scripts page with categories" width="900">
</p>

**If you like my work feel free to support me on:**<br>
[![PayPal](https://img.shields.io/badge/PayPal-8A2BE2?style=for-the-badge&logo=paypal&labelColor=9370DB)](https://paypal.me/kurotaku1337)
[![Ko-fi](https://img.shields.io/badge/Kofi-8A2BE2?style=for-the-badge&logo=ko-fi&labelColor=9370DB)](https://ko-fi.com/kurotaku1337)

---

## Screenshots

<details>
<summary><strong>Categories Settings</strong>: categories, view modes and order</summary>
<img src="images/screenshots/page_settings_1.png" alt="The categories settings page" width="900">
</details>

<details>
<summary><strong>Export Settings</strong>: export scripts as stored or as .sh files</summary>
<img src="images/screenshots/page_settings_2.png" alt="The export settings page" width="900">
</details>

<details>
<summary><strong>Miscellaneous Settings</strong>: clean interface, custom CSS and more</summary>
<img src="images/screenshots/page_settings_3.png" alt="The miscellaneous settings page" width="900">
</details>

---

## Installation

You can either install it from the Community Applications in your Unraid Server or manually.

1. Ensure you have the [User Scripts plugin](https://forums.unraid.net/topic/48286-plugin-ca-user-scripts/) installed
2. Connect to your Unraid server via SSH
3. Run:
   ```bash
   cd /boot/config/plugins
   wget https://github.com/Kurotaku-sama/unraid.user.scripts.enhanced/raw/main/user.scripts.enhanced.plg
   plugin install /boot/config/plugins/user.scripts.enhanced.plg
   ```

---

## Features

- **Script Categories**: Organize scripts into collapsible categories, with support for nested subcategories up to a configurable depth
- **Drag & Drop Ordering**: Reorder and reparent categories via a dedicated "Change Order" dialog powered by Sortable.js
- **Drag & Drop Script Assignment**: Assign scripts to categories via drag and drop in the Category Settings dialog
- **View Modes**: Two view modes can be used, List & Panel, configurable globally or per category
- **Mobile Optimized**: Panel view can be forced automatically on mobile devices to keep List View from overflowing
- **Custom Category Styling**: Assign a custom CSS class to individual categories via Advanced Options for individual styling
- **Search**: Search directly within the User Scripts page for your scripts
- **Clean Interface**: Hide unwanted elements to reduce page size
- **Custom CSS**: Adjust the appearance to match your theme
- **Export**: Export your scripts as they are stored on your drive or directly as usable .sh files
- **Bugfixes**: Fixes some bugs of the original User Scripts plugin
- **And much more**

---

## Support

For support or bug reports, check out the [Unraid forum thread](https://forums.unraid.net/topic/191294-plugin-user-scripts-enhanced/), open an [issue on GitHub](https://github.com/Kurotaku-sama/unraid.user.scripts.enhanced/issues) or contact me via Discord: **Kurotaku**. Please describe the exact steps to reproduce the problem, add your Unraid version and, if possible, logs or screenshots of the error.

---

## Notes

- This plugin enhances but does not replace the original User Scripts functionality. <br>All core functions are only provided by the original plugin.

- If you uninstall the plugin, all configuration and category data will be deleted. <br>
Therefore, it's recommended to back up the config and categories beforehand if you plan to reinstall the plugin later.<br>
You can restore them by placing the backed-up files into
<code>/boot/config/plugins/user.scripts.enhanced</code>.

---

## Disclaimer

This plugin is provided as-is without warranty. The developer cannot be held responsible for any data loss or system instability. Always maintain backups of important scripts and configurations.

---

## Libraries Used

- **[CodeMirror](https://codemirror.net/)**
  Used to provide a clean, responsive, syntax-highlighted editor for the *Custom CSS* field, making it easier to write and maintain custom styles directly within the plugin settings.
- **[Sortable.js](https://sortablejs.github.io/Sortable/)**
  Used to provide drag and drop functionality for category ordering and script assignment.
- **[SweetAlert2](https://sweetalert2.github.io/)**
  Used for all dialogs and for the short confirmation toasts, styled to match the Unraid theme.

---

## Known Issues

- Rapidly refreshing the page multiple times can cause AJAX requests to be aborted or delayed by the browser. This behavior depends on the browser used, for example it occurs in Firefox but typically not in Chromium-based browsers. As a result, slower loading times may occur because the PHP backend is briefly overwhelmed handling these requests. Despite this, the categories and scripts will typically load correctly after a short delay.
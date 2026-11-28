// SweetAlert 2 with the presets of the plugin
import sweetalert2 from "../../vendor/sweetalert2/sweetalert2.esm.all.min.js";

// Every dialog, in the theme of Unraid
window.swal2 = sweetalert2.mixin({ theme: is_dark_theme ? 'dark' : 'light', width: 480 });

// Short confirmations as toast in the lower right corner
window.toast2 = window.swal2.mixin({
    toast: true,
    position: 'bottom-end',
    width: 360,
    timer: 3000,
    timerProgressBar: true,
    showConfirmButton: false
});
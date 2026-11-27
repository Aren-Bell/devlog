import { apiEnabled } from "./services/storage.js";
import { refreshState } from "./services/api.js";
import { registerActions } from "./controllers/actions.js";
import { registerForms } from "./controllers/forms.js";
import { initializeRuntime } from "./controllers/runtime.js";
import { render } from "./router.js";

function start() {
  registerActions();
  registerForms();
  initializeRuntime();
  render();
}
if (apiEnabled) {
  document.querySelector("#main").textContent =
    "Mengambil data dari MongoDB...";
  refreshState()
    .then(start)
    .catch((error) => {
      document.querySelector("#main").textContent =
        "Gagal memuat data: " +
        error.message +
        ". Muat ulang untuk mencoba lagi.";
    });
} else start();

import { apiEnabled } from "./services/storage.js";
import { refreshState } from "./services/api.js";
import { registerActions } from "./controllers/actions.js";
import { registerForms } from "./controllers/forms.js";
import { initializeRuntime } from "./controllers/runtime.js";
import { render } from "./router.js";

const loadingMain = document.querySelector("#main");

function loadingSkeleton() {
  render();
  loadingMain.classList.add("is-loading");
  loadingMain.setAttribute("aria-busy", "true");
  loadingMain.setAttribute("inert", "");
  document.querySelector("#floating-actions").setAttribute("inert", "");
}

function start() {
  if (apiEnabled) window.removeEventListener("hashchange", loadingSkeleton);
  loadingMain.classList.remove("is-loading");
  loadingMain.removeAttribute("aria-busy");
  loadingMain.removeAttribute("inert");
  document.querySelector("#floating-actions").removeAttribute("inert");
  registerActions();
  registerForms();
  initializeRuntime();
  render();
}
if (apiEnabled) {
  window.addEventListener("hashchange", loadingSkeleton);
  loadingSkeleton();
  refreshState()
    .then(start)
    .catch((error) => {
      window.removeEventListener("hashchange", loadingSkeleton);
      loadingMain.classList.remove("is-loading");
      loadingMain.removeAttribute("inert");
      document.querySelector("#floating-actions").replaceChildren();
      document.querySelector("#floating-actions").removeAttribute("inert");
      loadingMain.removeAttribute("aria-busy");
      document.querySelector("#main").textContent =
        "Gagal memuat data: " +
        error.message +
        ". Muat ulang untuk mencoba lagi.";
    });
} else start();

import { apiEnabled } from "./services/storage.js";
import { refreshState } from "./services/api.js";
import { registerActions } from "./controllers/actions.js";
import { registerForms } from "./controllers/forms.js";
import { initializeRuntime } from "./controllers/runtime.js";
import { render } from "./router.js";

const loadingMain = document.querySelector("#main");

function loadingSkeleton() {
  const card = `<div class="panel skeleton-card"><div class="skeleton-bar skeleton-short"></div><div class="skeleton-bar"></div><div class="skeleton-bar skeleton-medium"></div></div>`;
  const route = location.hash.slice(1).split("/")[0] || "dashboard";
  const content = route === "dashboard"
    ? `<div class="dashboard-grid"><div class="panel"><div class="skeleton-bar skeleton-medium"></div><div class="skeleton-calendar">${Array(42).fill('<span class="skeleton-day"></span>').join("")}</div>${card}</div><div class="right-stack">${card}${card}</div></div>`
    : `<div class="skeleton-bar skeleton-search"></div><div class="cards">${card.repeat(6)}</div>`;
  loadingMain.setAttribute("aria-busy", "true");
  loadingMain.innerHTML = `<div class="loading-status" role="status">Memuat halaman…</div><div class="loading-skeleton" aria-hidden="true">${content}</div>`;
}

function start() {
  loadingMain.removeAttribute("aria-busy");
  registerActions();
  registerForms();
  initializeRuntime();
  render();
}
if (apiEnabled) {
  loadingSkeleton();
  refreshState()
    .then(start)
    .catch((error) => {
      loadingMain.removeAttribute("aria-busy");
      document.querySelector("#main").textContent =
        "Gagal memuat data: " +
        error.message +
        ". Muat ulang untuk mencoba lagi.";
    });
} else start();

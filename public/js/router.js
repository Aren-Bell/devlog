import { $, $$, db, go, main, empty } from "./shared.js";
import { dashboard } from "./pages/dashboard.js";
import { notesPage, noteForm } from "./pages/notes.js";
import { pathsPage, pathDetail, pathForm } from "./pages/paths.js";
import { eventsPage } from "./pages/events.js";
import { learnPage, sessionPage } from "./pages/session.js";
export function render() {
  const [route, id] = location.hash.slice(1).split("/");
  const page = route || "dashboard";
  $$("[data-nav]").forEach((a) =>
    a.classList.toggle("active", a.dataset.nav === page),
  );
  $("#floating-actions").replaceChildren();
  try {
    if (page === "notes") notesPage(id);
    else if (page === "new") noteForm();
    else if (page === "edit") noteForm(id);
    else if (page === "paths") id ? pathDetail(id) : pathsPage();
    else if (page === "path-new") pathForm();
    else if (page === "events") eventsPage();
    else if (page === "learn") learnPage();
    else if (page === "session") sessionPage();
    else if (page === "finish") db.session ? noteForm(null, true) : go("notes");
    else dashboard();
    const floating = $("#floating-actions");
    main.querySelectorAll(".page-actions button, .action-bar .actions button").forEach((button) => floating.append(button));
    main.querySelectorAll(".page-actions, .action-bar").forEach((element) => element.remove());
  } catch {
    main.innerHTML = empty(
      "Halaman gagal dimuat. Muat ulang halaman untuk mencoba kembali.",
    );
  }
}

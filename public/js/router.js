import { $, $$, db, go, main, empty } from "./shared.js";
import { dashboard } from "./pages/dashboard.js";
import { notesPage, noteForm } from "./pages/notes.js";
import { pathsPage, pathDetail, pathForm } from "./pages/paths.js";
import { eventsPage } from "./pages/events.js";
import { learnPage, sessionPage } from "./pages/session.js";
export function render() {
  const [page = "dashboard", id] = location.hash.slice(1).split("/");
  $("#crumb").textContent =
    "Ruang personal / " +
    ({
      dashboard: "Dashboard",
      notes: "Catatan",
      paths: "Learning path",
      events: "Jadwal & tenggat",
      new: "Tambah catatan",
      learn: "Mulai belajar",
      session: "Sesi belajar",
      finish: "Selesaikan sesi",
      edit: "Edit catatan",
      "path-new": "Buat path",
    }[page] || "Dashboard");
  $$("[data-nav]").forEach((a) =>
    a.classList.toggle("active", a.dataset.nav === page),
  );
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
  } catch {
    main.innerHTML = empty(
      "Halaman gagal dimuat. Muat ulang halaman untuk mencoba kembali.",
    );
  }
}


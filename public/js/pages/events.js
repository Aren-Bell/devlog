import { $, esc, db, main, heading, button, modal, empty } from "../shared.js";
import { calendar } from "../services/calendar.js";
import { searchForm, bindSearch, matchesSearch, filterList } from "../services/search.js";
export function eventForm(id) {
  let e = db.events.find((e) => e.id === id) || {};
  modal(
    /* HTML */ `<h2>${id ? "Edit" : "Tambah"} jadwal / tenggat</h2>
      <form id="event-form" data-id="${id || ""}">
        <label for="event-title">Judul *</label
        ><input
          id="event-title"
          name="title"
          required
          maxlength="150"
          value="${esc(e.title)}"
        /><label for="event-date" class="section-space">Tanggal *</label
        ><input
          id="event-date"
          name="date"
          type="date"
          required
          value="${e.date || calendar.selected}"
        /><label for="event-type" class="section-space">Jenis</label
        ><select id="event-type" name="type">
          <option value="schedule">Jadwal belajar</option>
          <option value="deadline" ${e.type === "deadline" ? "selected" : ""}>
            Tenggat
          </option></select
        ><label for="event-desc" class="section-space">Keterangan</label
        ><textarea id="event-desc" name="description">
${esc(e.description)}</textarea>
        <div class="form-actions">
          ${button("Batal", "close")}<button type="submit" class="primary">
            Simpan
          </button>
        </div>
      </form>`,
  );
}
export function eventsPage(query = "", results = null, filters = {}) {
  main.innerHTML =
    heading(
      "Jadwal & tenggat",
      "Rencanakan satu sesi, atau beri dirimu target.",
      button("＋ Tambah jadwal", "event-new", "primary"),
    ) +
    searchForm("Cari jadwal berdasarkan judul atau keterangan", query, "events", filters) +
    /* HTML */ `<section class="panel">
      ${
        [...(results ?? filterList(db.events, {}, "date"))]
          .map(
            (e) =>
              /* HTML */ `<div class="deadline-row">
                <div class="deadline-date">
                  ${new Date(e.date + "T12:00").getDate()}<small
                    >${new Date(e.date + "T12:00").toLocaleDateString("id-ID", { month: "short" })}</small
                  >
                </div>
                <div style="flex:1">
                  <strong>${esc(e.title)}</strong>
                  <p>
                    ${e.type === "schedule" ? "Jadwal belajar" : "Tenggat"} ·
                    ${esc(e.description)}
                  </p>
                </div>
                ${button("Edit", "event:" + e.id, "quiet")}${button("Hapus", "delete-event:" + e.id, "quiet")}
              </div>`,
          )
          .join("") ||
        empty(
          results !== null ? "Tidak ada jadwal yang cocok. Coba kata kunci lain." : "Belum ada jadwal. Tambahkan rencana untuk sesi belajarmu berikutnya.",
        )
      }
    </section>`;
  bindSearch(async (search, request, filters) => request
    ? request("/events?" + new URLSearchParams({ search, ...filters }))
    : filterList(db.events.filter((event) => matchesSearch(search, [event.title, event.description])), filters, "date"),
  (search, found, filters) => eventsPage(search, found, filters));
}

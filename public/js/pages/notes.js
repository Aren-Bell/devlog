import { apiEnabled } from "../services/storage.js";
import { searchForm, bindSearch, matchesSearch, filterList } from "../services/search.js";
import {
  $,
  esc,
  day,
  dateText,
  duration,
  db,
  go,
  main,
  tagName,
  statusLabel,
  heading,
  button,
  modal,
  empty,
  draftKey,
} from "../shared.js";
export function noteCard(n) {
  return /* HTML */ `<button class="note-card panel" data-action="note:${n.id}">
    <div><span class="tag">${esc(tagName(n.tagId))}</span></div>
    <h3>${esc(n.title)}</h3>
    <p>${esc(n.content.slice(0, 110) || "Sesi belajar sudah dicatat.")}</p>
    <div class="meta">
      <span>${dateText(n.studyDate)}</span
      ><span>${duration(n.durationSeconds)}</span
      ><span>${statusLabel[n.understanding]}</span>
    </div>
  </button>`;
}
export function notesPage(folder, query = "", results = null, filters = {}) {
  let list = results ?? db.notes.filter((n) => (folder ? n.tagId === folder : !n.tagId));
  main.innerHTML =
    heading(
      folder ? tagName(folder) : "Catatan",
      "Hal yang dipelajari, disimpan dengan caramu.",
      button("＋ Tambah catatan", "new", "primary"),
    ) +
    searchForm("Cari catatan berdasarkan judul atau isi", query, "notes", filters) +
    (results !== null
      ? `<div class="section-head"><h2>Hasil pencarian</h2><span class="count">${list.length} catatan</span></div>`
      : folder
      ? /* HTML */ `<div class="toolbar folder-actions">
          <a href="#notes">‹ Semua folder</a
          >${button("🗑 Hapus folder", "delete-tag:" + folder, "plain-action danger")}
        </div>`
      : /* HTML */ `<div class="section-head">
            <h2>Folder belajar</h2>
            ${button("＋ Buat folder", "tag-new", "quiet")}
          </div>
          <div class="folder-grid">
            ${
              db.tags
                .map(
                  (t) =>
                    /* HTML */ `<button
                      class="folder"
                      data-action="folder:${t.id}"
                    >
                      <div class="folder-icon">▱</div>
                      <strong>${esc(t.name)}</strong
                      ><small
                        >${db.notes.filter((n) => n.tagId === t.id).length}
                        catatan</small
                      >
                    </button>`,
                )
                .join("") ||
              empty("Buat tag untuk mengumpulkan catatan dalam folder.")
            }
          </div>
          <div class="section-head">
            <h2>Tanpa folder</h2>
            <span class="count">${list.length} catatan</span>
          </div>`) +
    /* HTML */ `<div class="cards">
      ${list.map(noteCard).join("") || empty(results !== null ? "Tidak ada catatan yang cocok. Coba kata kunci lain." : "Belum ada catatan di sini.")}
    </div>`;
  bindSearch(async (search, request, filters) => {
    if (request) {
      const params = new URLSearchParams({ search, ...filters });
      if (folder) params.set("tagId", folder);
      return request("/notes?" + params);
    }
    return filterList(db.notes.filter((note) => (!folder || note.tagId === folder) && matchesSearch(search, [note.title, note.content])), filters, "studyDate");
  }, (search, found, filters) => notesPage(folder, search, found, filters));
}
export function tagOptions(id) {
  return /* HTML */ `<option value="">Tanpa folder</option>
    ${db.tags.map((t) => /* HTML */ `<option value="${t.id}" ${id === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}
    <option value="__new__">＋ Buat tag baru</option>`;
}
export function understandingOptions(v) {
  return (
    '<option value="">Pilih status</option>' +
    Object.entries(statusLabel)
      .map(
        ([k, t]) =>
          /* HTML */ `<option value="${k}" ${v === k ? "selected" : ""}>
            ${t}
          </option>`,
      )
      .join("")
  );
}
export function noteForm(id, finish = false) {
  let n = id ? db.notes.find((n) => n.id === id) : null;
  if (id && !n) {
    go("notes");
    return;
  }
  let s = finish ? db.session : null,
    draft = null;
  if (!finish)
    try {
      draft = JSON.parse(localStorage.getItem(draftKey(id)));
    } catch {}
  if (finish && apiEnabled && s)
    try {
      const saved = JSON.parse(
        localStorage.getItem("devlog-session-draft:" + s.id),
      );
      if (saved) {
        s.content = saved.content;
        s.understanding = saved.understanding;
      }
    } catch {}
  let v = s || (draft ? { ...n, ...draft } : n) || {},
    seconds = s ? s.elapsed : v.durationSeconds || 0;
  main.innerHTML =
    heading(
      finish ? "Selesaikan sesi" : n ? "Edit catatan" : "Tambah catatan",
      finish
        ? "Simpan hasil belajarmu. Waktu pengisian tidak ikut dihitung."
        : "Catat satu hal yang sekarang kamu pahami.",
    ) +
    /* HTML */ `<div class="form-wrap">
      ${draft ? '<p class="notice">Draft lokal dipulihkan. Periksa kembali sebelum menyimpan.</p>' : ""}
      <form
        id="note-form"
        class="panel"
        data-id="${id || ""}"
        data-finish="${finish}"
      >
        <div class="form-grid">
          <div class="full">
            <label for="title">Judul *</label
            ><input
              id="title"
              name="title"
              maxlength="150"
              required
              value="${esc(v.title)}"
              ${finish ? "readonly" : ""}
            />
          </div>
          <div>
            <label for="tagId">Tag / folder</label
            ><select
              id="tagId"
              name="tagId"
              ${finish || n?.pathId ? "disabled" : ""}
            >
              ${tagOptions(v.tagId)}
            </select>
            <p class="hint">
              ${finish && s.pathId ? "Tag mengikuti learning path." : "Tag menentukan folder. Boleh dibiarkan kosong."}
            </p>
          </div>
          <div>
            <label for="studyDate">Tanggal belajar *</label
            ><input
              id="studyDate"
              name="studyDate"
              type="date"
              required
              max="${day()}"
              value="${v.studyDate || day()}"
              ${finish ? "readonly" : ""}
            />
          </div>
          <div class="full">
            <label>Durasi belajar *</label>
            <div class="duration-input">
              ${[
                ["hours", "Jam", Math.floor(seconds / 3600)],
                ["minutes", "Menit", Math.floor((seconds % 3600) / 60)],
                ["seconds", "Detik", seconds % 60],
              ]
                .map(
                  ([key, label, val]) =>
                    /* HTML */ `<div>
                      <label for="${key}">${label}</label
                      ><input
                        id="${key}"
                        name="${key}"
                        type="number"
                        min="0"
                        step="1"
                        value="${val}"
                        ${finish ? "readonly" : ""}
                      />
                    </div>`,
                )
                .join("")}
            </div>
          </div>
          <div class="full">
            <label for="content">Catatan</label
            ><textarea
              id="content"
              name="content"
              maxlength="20000"
              placeholder="Apa yang kamu pelajari hari ini?"
            >
${esc(v.content)}</textarea>
          </div>
          <div class="full">
            <label for="understanding">Status pemahaman *</label
            ><select id="understanding" name="understanding" required>
              ${understandingOptions(v.understanding)}
            </select>
          </div>
        </div>
        <p id="form-error" class="error" role="alert"></p>
        <div class="form-actions">
          ${button(finish ? "Kembali ke sesi" : "Batal", finish ? "active" : "notes")}<button
            class="primary"
            type="submit"
          >
            Simpan catatan
          </button>
        </div>
        <p class="hint">
          ${apiEnabled ? "Catatan disimpan melalui API ke MongoDB." : "Pratinjau UI: tersimpan di browser ini, belum di MongoDB."}
        </p>
      </form>
    </div>`;
}
export function noteDetail(id) {
  let n = db.notes.find((n) => n.id === id);
  if (!n) return;
  modal(
    /* HTML */ `<span class="tag">${esc(tagName(n.tagId))}</span>
      <div class="note-detail-heading"><h2>${esc(n.title)}</h2><div class="note-detail-tools">${button("✎ Edit", "edit:" + n.id, "plain-action edit")}${button("🗑 Hapus", "delete-note:" + n.id, "plain-action danger")}</div></div>
      <div class="meta">
        ${dateText(n.studyDate)} · ${duration(n.durationSeconds)} ·
        ${statusLabel[n.understanding]}
      </div>
      <p class="reading">${esc(n.content || "Tidak ada isi catatan.")}</p>
      <div class="actions note-detail-bottom">
        ${button("‹ Kembali", "close", "plain-action")}${button("Lanjutkan ▷", "continue-note:" + n.id, "plain-action edit")}
      </div>`,
  );
}

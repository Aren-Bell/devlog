import { apiEnabled } from "../services/storage.js";
import {
  $,
  esc,
  dateText,
  duration,
  db,
  go,
  main,
  tagName,
  heading,
  button,
} from "../shared.js";
import { elapsed } from "../services/session.js";
import { tagOptions } from "./notes.js";
export function learnPage() {
  if (db.session) {
    go("session");
    return;
  }
  main.innerHTML =
    heading("Mulai belajar", "Satu topik. Satu sesi. Selangkah lebih paham.") +
    /* HTML */ `<div class="form-wrap">
      <div class="notice">
        Ingin mengikuti langkah yang sudah tersusun?
        <a href="#paths"><strong>Buka learning path ↗</strong></a>
      </div>
      <form id="learn-form" class="panel">
        <h2>Belajar bebas</h2>
        <div class="section-space">
          <label for="learn-title">Judul sesi *</label
          ><input id="learn-title" name="title" required maxlength="150" />
        </div>
        <div class="section-space">
          <label for="learn-tag">Tag / folder</label
          ><select id="learn-tag" name="tagId">
            ${tagOptions()}
          </select>
        </div>
        <div class="timer">00:00:00</div>
        <button type="submit" class="primary">▷ Mulai</button>
        <p class="hint">Tanggal diisi otomatis saat sesi dimulai.</p>
      </form>
    </div>`;
}
export function sessionPage() {
  let s = db.session;
  if (!s) {
    go("learn");
    return;
  }
  main.innerHTML =
    heading(
      "Sesi belajar",
      "Berikan ruang untuk memahami, bukan sekadar menyelesaikan.",
    ) +
    /* HTML */ `<section class="panel session-panel">
      <span class="tag">${esc(tagName(s.tagId))}</span>
      <h2 class="section-space">${esc(s.title)}</h2>
      ${s.goal ? /* HTML */ `<p class="sub">Target: ${esc(s.goal)}</p>` : ""}
      <div class="timer" id="timer">${duration(elapsed())}</div>
      <p class="sub">
        ${s.status === "running" ? "Waktu belajar sedang berjalan" : "Sesi dijeda"}
        · ${dateText(s.studyDate)}
      </p>
      <div class="actions">
        ${button(s.status === "running" ? "Ⅱ Jeda" : "▷ Lanjutkan", s.status === "running" ? "pause" : "resume")}${button("Selesai", "finish", "primary")}
      </div>
      ${button("Batalkan sesi", "cancel-session", "quiet")}
      <p class="hint">
        ${apiEnabled ? "Sesi tersimpan di server. Heartbeat setiap 5 menit." : "Pratinjau lokal. Timer dijeda saat tab ditutup atau dimuat ulang."}
      </p>
    </section>`;
}

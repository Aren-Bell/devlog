import {
  $,
  esc,
  day,
  dateText,
  duration,
  db,
  main,
  tagName,
  heading,
  button,
  empty,
} from "../shared.js";
import {
  calendar,
  eventsForCalendar,
  upcomingDeadlines,
  calendarTone,
} from "../services/calendar.js";
export function dashboard() {
  let all = eventsForCalendar(),
    y = calendar.month.getFullYear(),
    m = calendar.month.getMonth(),
    offset = (new Date(y, m, 1).getDay() + 6) % 7,
    today = day();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const visibleCells = Math.ceil((offset + daysInMonth) / 7) * 7;
  let cal = "";
  for (let cell = 0; cell < visibleCells; cell++) {
    const date = new Date(y, m, cell - offset + 1);
    const outsideMonth = date.getMonth() !== m;
    const d = day(date);
    const items = all.filter((event) => event.date === d);
    const tones = [...new Set(items.map((event) => calendarTone(event, today)))];
    cal += /* HTML */ `<button
      class="day ${outsideMonth ? "outside-month" : ""} ${d < today ? "past" : ""} ${d === today ? "today" : ""} ${d === calendar.selected ? "selected" : ""}"
      data-action="date:${d}"
      aria-label="${dateText(d)}${outsideMonth ? ", bulan sebelah" : ""}${d < today ? ", sudah lewat" : ""}${items.length ? ", " + items.map((event) => event.type).join(", ") : ""}"
      aria-pressed="${d === calendar.selected}"
    >
      ${date.getDate()}<span class="day-indicators" aria-hidden="true">${tones.map((tone) => `<i class="dot ${tone}"></i>`).join("")}</span>
    </button>`;
  }
  const recentStart = day(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - 2));
  const nearEnd = day(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 3));
  const recent = (note) => note.studyDate >= recentStart && note.studyDate <= today;
  const near = (event) => event.date <= nearEnd;
  const recentNotes = db.notes.filter(recent);
  const deadlines = upcomingDeadlines();
  const nearDeadlines = deadlines.filter(near);
  const notes = [...(recentNotes.length ? recentNotes : db.notes)]
    .sort((a, b) => b.studyDate.localeCompare(a.studyDate) || b.createdAt.localeCompare(a.createdAt));
  const due = nearDeadlines.length ? nearDeadlines : deadlines;
  const agenda = all.filter((event) => event.date === calendar.selected);
  main.innerHTML =
    heading(
      "Sedikit lagi, lebih paham.",
      "Setiap sesi kecil punya tempat di sini.",
      /* HTML */ `<div class="date-label">
        ${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
      </div>`,
    ) +
    /* HTML */ `<div class="dashboard-grid">
        <section class="panel calendar">
          <div class="section-head">
            <h2>Kalender belajar</h2>
            ${button("＋ Jadwal", "event-new", "quiet")}
          </div>
          <div class="calendar-controls">
            <div class="month-navigation">
            <button type="button" class="month-arrow" data-action="month-prev" aria-label="Bulan sebelumnya">‹</button><span class="month-title" aria-live="polite"
              >${calendar.month.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</span
            ><button type="button" class="month-arrow" data-action="month-next" aria-label="Bulan berikutnya">›</button>
            </div>${button("Hari ini", "month-today", "quiet")}
          </div>
          <div class="weekdays">
            ${["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"].map((d) => /* HTML */ `<span>${d}</span>`).join("")}
          </div>
          <div class="days">${cal}</div>
          <div class="calendar-legend">
            <span><i class="dot history"></i>Riwayat / lewat</span><span><i class="dot schedule"></i>Jadwal belajar</span
            ><span><i class="dot deadline"></i>Tenggat</span>
          </div>
          <div class="day-agenda">
            <h3>${dateText(calendar.selected)}</h3>
            <div class="dashboard-list agenda-list" tabindex="0" aria-label="Aktivitas tanggal terpilih">${agenda.length ? agenda.map((e) => /* HTML */ `<div class="agenda-item"><i class="dot ${calendarTone(e, today)}" aria-hidden="true"></i><div><strong>${esc(e.title)}</strong><p>${e.type}${e.date < today && e.kind !== "history" ? " · Sudah lewat" : ""}</p></div></div>`).join("") : "<p>Belum ada aktivitas pada tanggal ini.<br>Satu sesi kecil bisa jadi awal yang baik.</p>"}</div>
          </div>
        </section>
        <div class="right-stack">
          <section class="panel">
            <div class="section-head">
              <h2>Aktivitas terbaru</h2>
              <a href="#notes">Semua catatan ↗</a>
            </div>
            <div class="dashboard-list activity-list" tabindex="0" aria-label="Daftar aktivitas terbaru">${
              db.session
                ? /* HTML */ `<button class="activity" data-action="active">
                    <span class="tag"
                      >${db.session.status === "running" ? "Sedang belajar" : "Sesi dijeda"}</span
                    >
                    <h3>${esc(db.session.title)}</h3>
                    <span class="meta"
                      >${esc(tagName(db.session.tagId))} · Lanjutkan sesi</span
                    >
                  </button>`
                : ""
            }${
              notes
                .map(
                  (n) =>
                    /* HTML */ `<button
                      class="activity"
                      data-action="note:${n.id}"
                    >
                      <div class="activity-title">
                        ${esc(n.title)}<span>↗</span>
                      </div>
                      <p>${esc(n.content.slice(0, 70) || "Sesi selesai")}</p>
                      <div class="meta">
                        <span class="tag">${esc(tagName(n.tagId))}</span
                        ><span>${duration(n.durationSeconds)}</span
                        ><span>${dateText(n.studyDate)}</span>
                      </div>
                    </button>`,
                )
                .join("") ||
              (!db.session
                ? empty(
                    "Belum ada catatan. Mulai sesi pertamamu atau catat hal yang baru dipelajari.",
                  )
                : "")
            }</div>
          </section>
          <section class="panel">
            <div class="section-head">
              <h2>Tenggat terdekat</h2>
              <a href="#events">Lihat jadwal ↗</a>
            </div>
            <div class="dashboard-list deadline-list" tabindex="0" aria-label="Daftar tenggat terdekat">${
              due
                .map(
                  (e) =>
                    /* HTML */ `<div class="deadline-row">
                      <div class="deadline-date">
                        ${new Date(e.date + "T12:00").getDate()}<small
                          >${new Date(e.date + "T12:00").toLocaleDateString("id-ID", { month: "short" })}</small
                        >
                      </div>
                      <div>
                        <strong>${esc(e.title)}</strong>
                        <p>
                          ${e.type} ·
                          ${e.date < day() ? "Sudah terlewat" : dateText(e.date)}
                        </p>
                      </div>
                    </div>`,
                )
                .join("") ||
              empty(
                "Belum ada tenggat. Atur target saat membuat path, atau tambahkan tenggat sendiri.",
              )
            }</div>
          </section>
        </div>
      </div>
      <section class="action-bar">
        <div>
          <h3>Sisihkan waktu untuk hal yang ingin kamu pahami.</h3>
          <p class="sub">Tulis yang sudah dipelajari, atau mulai sesi baru.</p>
        </div>
        <div class="actions">
          ${button("＋ Tambah catatan", "new")}${button("▷ Mulai belajar", "learn", "primary")}
        </div>
      </section>`;
}

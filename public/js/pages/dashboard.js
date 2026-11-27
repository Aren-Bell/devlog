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
} from "../services/calendar.js";
export function dashboard() {
  let all = eventsForCalendar(),
    y = calendar.month.getFullYear(),
    m = calendar.month.getMonth(),
    offset = (new Date(y, m, 1).getDay() + 6) % 7,
    days = new Date(y, m + 1, 0).getDate();
  let cal = Array(offset).fill("<span></span>").join("");
  for (let i = 1; i <= days; i++) {
    let d = `${y}-${String(m + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    cal += /* HTML */ `<button
      class="day ${d === day() ? "today" : ""} ${d === calendar.selected ? "selected" : ""}"
      data-action="date:${d}"
      aria-label="${dateText(d)}${all.some((e) => e.date === d) ? ", ada aktivitas" : ""}"
      aria-pressed="${d === calendar.selected}"
    >
      ${i}${all.some((e) => e.date === d) ? '<span class="dot"></span>' : ""}
    </button>`;
  }
  let notes = [...db.notes]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3),
    due = upcomingDeadlines().slice(0, 3),
    agenda = all.filter((e) => e.date === calendar.selected);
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
            <span class="month-title"
              >${calendar.month.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</span
            >${button("‹", "month-prev")}${button("Hari ini", "month-today", "quiet")}${button("›", "month-next")}
          </div>
          <div class="weekdays">
            ${["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"].map((d) => /* HTML */ `<span>${d}</span>`).join("")}
          </div>
          <div class="days">${cal}</div>
          <div class="calendar-legend">
            <span><i></i>Riwayat</span><span><i></i>Jadwal belajar</span
            ><span><i></i>Tenggat</span>
          </div>
          <div class="day-agenda">
            <h3>${dateText(calendar.selected)}</h3>
            ${agenda.length ? agenda.map((e) => /* HTML */ `<p><strong>${esc(e.title)}</strong><br />${e.type}</p>`).join("") : "<p>Belum ada aktivitas pada tanggal ini.<br>Satu sesi kecil bisa jadi awal yang baik.</p>"}
          </div>
        </section>
        <div class="right-stack">
          <section class="panel">
            <div class="section-head">
              <h2>Aktivitas terbaru</h2>
              <a href="#notes">Semua catatan ↗</a>
            </div>
            ${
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
            }
          </section>
          <section class="panel">
            <div class="section-head">
              <h2>Tenggat terdekat</h2>
              <a href="#events">Lihat jadwal ↗</a>
            </div>
            ${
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
            }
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

import { apiEnabled } from "../services/storage.js";
import { sessionRequest, pauseOnExit } from "../services/api.js";
import {
  $,
  uid,
  day,
  duration,
  db,
  save,
  toast,
  main,
  draftKey,
} from "../shared.js";
import { elapsed } from "../services/session.js";
import { pause } from "./session.js";
import { render } from "../router.js";
export function autosave() {
  let f = $("#note-form");
  if (f) {
    let d = Object.fromEntries(new FormData(f));
    d.durationSeconds =
      Number(d.hours || 0) * 3600 +
      Number(d.minutes || 0) * 60 +
      Number(d.seconds || 0);
    try {
      if (f.dataset.finish === "true" && db.session) {
        db.session.content = d.content;
        db.session.understanding = d.understanding;
        if (apiEnabled)
          localStorage.setItem(
            "devlog-session-draft:" + db.session.id,
            JSON.stringify(d),
          );
        else save();
      } else localStorage.setItem(draftKey(f.dataset.id), JSON.stringify(d));
    } catch {
      toast("Draft gagal disimpan di browser.");
    }
  }
  if (db.session) {
    if (apiEnabled) {
      if (db.session.status === "running")
        sessionRequest("heartbeat").catch((error) => toast(error.message));
    } else {
      db.session.lastHeartbeatAt = Date.now();
      save();
    }
  }
}
export function initializeRuntime() {
  setInterval(autosave, 300000);
  setInterval(() => {
    if ($("#timer")) $("#timer").textContent = duration(elapsed());
  }, 1000);
  window.addEventListener("pagehide", () => {
    autosave();
    if (apiEnabled) pauseOnExit();
    else pause();
  });
  window.addEventListener("hashchange", () => {
    render();
    main.focus();
  });
  $("#theme").onclick = () => {
    document.body.classList.toggle("dark");
    localStorage.setItem(
      "devlog-theme",
      document.body.classList.contains("dark") ? "dark" : "light",
    );
  };
  if (localStorage.getItem("devlog-theme") === "dark")
    document.body.classList.add("dark");
  if (apiEnabled) {
    $("#sample").hidden = true;
    $(".local-label").textContent = "MongoDB terhubung";
  }
  $("#sample").onclick = () => {
    if (
      !confirm(
        "Tambahkan data contoh untuk mencoba UI? Data pribadi yang ada tetap disimpan.",
      )
    )
      return;
    if (db.notes.some((n) => n.sample))
      return toast("Data contoh sudah tersedia.");
    let t = db.tags.find((t) => t.name === "JavaScript") || {
      id: uid(),
      name: "JavaScript",
    };
    if (!db.tags.includes(t)) db.tags.push(t);
    db.notes.push(
      {
        id: uid(),
        title: "Memahami array, satu langkah lagi",
        tagId: t.id,
        studyDate: day(),
        durationSeconds: 2700,
        content:
          "Data contoh: mencoba filter untuk menyaring catatan, lalu map untuk mengambil judulnya.",
        understanding: "perlu_latihan",
        createdAt: new Date().toISOString(),
        sample: true,
      },
      {
        id: uid(),
        title: "Function dan nilai kembalian",
        tagId: null,
        studyDate: day(new Date(Date.now() - 86400000)),
        durationSeconds: 1800,
        content:
          "Data contoh: return mengembalikan nilai agar bisa digunakan kembali.",
        understanding: "sudah_paham",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        sample: true,
      },
    );
    db.events.push({
      id: uid(),
      title: "Contoh: latihan CRUD Express",
      date: day(new Date(Date.now() + 86400000 * 2)),
      type: "deadline",
      description: "Data contoh untuk kalender.",
    });
    save();
    render();
    toast("Data contoh ditambahkan, tersimpan lokal.");
  };
  if (!apiEnabled && db.session?.status === "running") {
    db.session.status = "paused";
    save();
  }
}

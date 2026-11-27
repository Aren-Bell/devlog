import { sampleData } from "../data/sample-data.js";
import { apiEnabled } from "../services/storage.js";
import { sessionRequest, pauseOnExit } from "../services/api.js";
import {
  $,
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
  if (apiEnabled) {
    $("#sample").hidden = true;
  }
  $("#sample").onclick = () => {
    if (
      !confirm(
        "Tambahkan data contoh untuk mencoba UI? Data pribadi yang ada tetap disimpan.",
      )
    )
      return;
    const examples = sampleData();
    let added = 0;
    for (const key of ["tags", "paths", "notes", "events"]) {
      for (const record of examples[key]) {
        if (!db[key].some((item) => item.id === record.id)) {
          db[key].push(record);
          added++;
        }
      }
    }
    if (!added) return toast("Data contoh sudah tersedia.");
    save();
    render();
    toast("Data contoh ditambahkan, tersimpan lokal.");
  };
  if (!apiEnabled && db.session?.status === "running") {
    db.session.status = "paused";
    save();
  }
}

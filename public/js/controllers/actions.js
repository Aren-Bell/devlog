import { apiEnabled } from "../services/storage.js";
import {
  remoteActions,
  handleApiAction,
  handleApiChecklist,
  handleApiNewTag,
} from "./api-controller.js";
import {
  $,
  uid,
  day,
  db,
  save,
  toast,
  go,
  dialog,
  button,
  modal,
} from "../shared.js";
import { calendar } from "../services/calendar.js";
import { template } from "../data/backend-path.js";
import { dashboard } from "../pages/dashboard.js";
import { noteDetail, tagOptions } from "../pages/notes.js";
import { eventForm } from "../pages/events.js";
import { addStep } from "../pages/paths.js";
import { startSession, pause } from "./session.js";
import { render } from "../router.js";
export function registerActions() {
  document.addEventListener("click", (e) => {
    let el = e.target.closest("[data-action]");
    if (!el) return;
    if (el.closest("form") && el.type !== "submit") e.preventDefault();
    const [a, id, stepId] = el.dataset.action.split(":");
    if (apiEnabled && remoteActions.has(a)) {
      handleApiAction(a, id, stepId);
      return;
    }
    if (a === "close") {
      dialog.close();
      return;
    }
    if (a === "month-prev" || a === "month-next") {
      calendar.month.setMonth(
        calendar.month.getMonth() + (a === "month-next" ? 1 : -1),
      );
      dashboard();
    } else if (a === "month-today") {
      calendar.month = new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1,
      );
      calendar.selected = day();
      dashboard();
    } else if (a === "date") {
      calendar.selected = id;
      dashboard();
    } else if (a === "new") go("new");
    else if (a === "learn") go("learn");
    else if (a === "notes" || a === "paths") go(a);
    else if (a === "active") {
      dialog.close();
      go("session");
    } else if (a === "folder") go("notes/" + id);
    else if (a === "note") noteDetail(id);
    else if (a === "edit") {
      dialog.close();
      go("edit/" + id);
    } else if (a === "delete-note") {
      if (confirm("Hapus catatan ini?")) {
        db.notes = db.notes.filter((n) => n.id !== id);
        save();
        dialog.close();
        render();
      }
    } else if (a === "continue-note") {
      let n = db.notes.find((n) => n.id === id);
      dialog.close();
      startSession({
        title: n.title,
        tagId: n.tagId,
        pathId: n.pathId,
        stepId: n.stepId,
      });
    } else if (a === "tag-new") {
      let name = prompt("Nama folder / tag");
      if (name?.trim()) {
        if (
          db.tags.some(
            (t) => t.name.toLowerCase() === name.trim().toLowerCase(),
          )
        )
          return toast("Nama folder sudah ada.");
        db.tags.push({ id: uid(), name: name.trim() });
        save();
        render();
      }
    } else if (a === "delete-tag") {
      if (db.paths.some((p) => p.tagId === id))
        return toast("Folder ini mengikuti path. Hapus melalui halaman path.");
      if (confirm("Hapus folder? Catatan tetap tersimpan tanpa folder.")) {
        db.tags = db.tags.filter((t) => t.id !== id);
        db.notes.forEach((n) => {
          if (n.tagId === id) n.tagId = null;
        });
        if (db.session?.tagId === id) db.session.tagId = null;
        save();
        go("notes");
      }
    } else if (a === "path-new") go("path-new");
    else if (a === "add-step") addStep();
    else if (a === "path") go("paths/" + id);
    else if (a === "follow") {
      let p = db.paths.find((p) => p.sourceTemplateId === template.id);
      if (!p) {
        if (db.tags.some((t) => t.name === "Backend Basic"))
          return toast(
            "Folder Backend Basic sudah ada. Gunakan nama folder lain sebelum mengikuti path.",
          );
        let tag = { id: uid(), name: template.title };
        db.tags.push(tag);
        p = {
          ...structuredClone(template),
          id: uid(),
          sourceTemplateId: template.id,
          tagId: tag.id,
          deadline: null,
        };
        db.paths.push(p);
        save();
      }
      go("paths/" + p.id);
    } else if (a === "deadline") {
      let p = db.paths.find((p) => p.id === id);
      modal(
        /* HTML */ `<h2>Tenggat path</h2>
          <form id="deadline-form" data-id="${id}">
            <label for="deadline">Tanggal (kosongkan untuk menghapus)</label
            ><input
              type="date"
              id="deadline"
              name="deadline"
              value="${p.deadline || ""}"
            />
            <div class="form-actions">
              ${button("Batal", "close")}<button type="submit" class="primary">
                Simpan
              </button>
            </div>
          </form>`,
      );
    } else if (a === "delete-path") {
      let p = db.paths.find((p) => p.id === id);
      if (db.session?.pathId === id)
        return toast("Selesaikan sesi aktif sebelum menghapus path.");
      if (confirm("Hapus path? Catatan tetap disimpan tanpa folder.")) {
        db.paths = db.paths.filter((p) => p.id !== id);
        db.tags = db.tags.filter((t) => t.id !== p.tagId);
        db.notes.forEach((n) => {
          if (n.tagId === p.tagId) n.tagId = null;
          if (n.pathId === id) {
            n.pathId = null;
            n.stepId = null;
          }
        });
        save();
        go("paths");
      }
    } else if (a === "step") {
      let p = db.paths.find((p) => p.id === id),
        s = p.steps.find((s) => s.id === stepId);
      startSession({
        title: s.title,
        goal: s.goal,
        tagId: p.tagId,
        pathId: p.id,
        stepId: s.id,
      });
    } else if (a === "event-new") eventForm();
    else if (a === "event") eventForm(id);
    else if (a === "delete-event") {
      if (apiEnabled) {
        handleApiAction(a, id, stepId);
        return;
      }
      if (confirm("Hapus jadwal ini?")) {
        db.events = db.events.filter((e) => e.id !== id);
        save();
        render();
      }
    } else if (a === "pause") {
      pause();
      render();
    } else if (a === "resume") {
      db.session.status = "running";
      db.session.runningSince = Date.now();
      save();
      render();
    } else if (a === "finish") {
      pause();
      go("finish");
    } else if (a === "cancel-session") {
      if (confirm("Batalkan sesi tanpa menyimpan catatan?")) {
        db.session = null;
        save();
        go("dashboard");
      }
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset.check) {
      if (apiEnabled) {
        handleApiChecklist(e.target);
        return;
      }
      const [p, s] = e.target.dataset.check.split(":");
      db.paths.find((x) => x.id === p).steps.find((x) => x.id === s).completed =
        e.target.checked;
      save();
      render();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.name === "tagId" && e.target.value === "__new__") {
      if (apiEnabled) {
        handleApiNewTag(e.target);
        return;
      }
      let name = prompt("Nama tag / folder baru");
      if (!name?.trim()) {
        e.target.value = "";
        return;
      }
      let tag = db.tags.find(
        (t) => t.name.toLowerCase() === name.trim().toLowerCase(),
      );
      if (!tag) {
        tag = { id: uid(), name: name.trim() };
        db.tags.push(tag);
        save();
      }
      e.target.innerHTML = tagOptions(tag.id);
      e.target.value = tag.id;
    }
  });
}

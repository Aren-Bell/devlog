import { apiEnabled } from "../services/storage.js";
import { handleApiForm } from "./api-controller.js";
import { saveNote } from "../services/notes.js";
import { $, uid, db, save, toast, go, dialog, draftKey } from "../shared.js";
import { startSession } from "./session.js";
import { render } from "../router.js";
export function registerForms() {
  document.addEventListener("submit", (e) => {
    e.preventDefault();
    if (apiEnabled) {
      handleApiForm(e.target);
      return;
    }
    let f = e.target,
      d = Object.fromEntries(new FormData(f));
    if (f.id === "note-form") {
      const result = saveNote({
        noteId: f.dataset.id,
        finishSession: f.dataset.finish === "true",
        fields: d,
      });
      if (!result.ok) {
        $("#form-error").textContent = result.message;
        return;
      }
      if (!result.finishedSession) {
        try {
          localStorage.removeItem(draftKey(f.dataset.id));
        } catch {
          toast("Catatan tersimpan, tetapi draft lokal gagal dibersihkan.");
        }
      }
      toast("Catatan tersimpan di browser.");
      go("notes" + (result.note.tagId ? "/" + result.note.tagId : ""));
    } else if (f.id === "learn-form") {
      if (!d.title.trim()) return;
      startSession({
        title: d.title.trim(),
        tagId: d.tagId || null,
        pathId: null,
        stepId: null,
      });
    } else if (f.id === "path-form") {
      if (
        !d.title.trim() ||
        db.tags.some(
          (t) => t.name.toLowerCase() === d.title.trim().toLowerCase(),
        )
      ) {
        $("#form-error").textContent =
          "Nama path wajib diisi dan belum dipakai folder lain.";
        return;
      }
      let fd = new FormData(f),
        titles = fd.getAll("stepTitle"),
        goals = fd.getAll("stepGoal");
      if (titles.some((t, i) => !t.trim() || !goals[i].trim())) return;
      let tag = { id: uid(), name: d.title.trim() };
      db.tags.push(tag);
      let p = {
        id: uid(),
        title: tag.name,
        tagId: tag.id,
        description: d.description,
        deadline: d.deadline || null,
        steps: titles.map((t, i) => ({
          id: uid(),
          title: t.trim(),
          goal: goals[i].trim(),
          completed: false,
        })),
      };
      db.paths.push(p);
      save();
      go("paths/" + p.id);
    } else if (f.id === "event-form") {
      if (!d.title.trim()) return;
      let existing = db.events.find((e) => e.id === f.dataset.id);
      if (existing) Object.assign(existing, d);
      else db.events.push({ ...d, title: d.title.trim(), id: uid() });
      save();
      dialog.close();
      render();
    } else if (f.id === "deadline-form") {
      db.paths.find((p) => p.id === f.dataset.id).deadline = d.deadline || null;
      save();
      dialog.close();
      render();
    }
  });
}

import { apiRequest, refreshState, sessionRequest } from "../services/api.js";
import { db } from "../services/storage.js";
import { template } from "../data/backend-path.js";
import { $, go, toast, dialog, draftKey } from "../shared.js";
import { render } from "../router.js";
import { tagOptions } from "../pages/notes.js";
export const remoteActions = new Set([
  "delete-note",
  "continue-note",
  "tag-new",
  "delete-tag",
  "follow",
  "delete-path",
  "step",
  "pause",
  "resume",
  "finish",
  "cancel-session",
]);
let busy = false;
async function perform(task) {
  if (busy) return;
  busy = true;
  try {
    await task();
  } catch (error) {
    const field = $("#form-error");
    if (field) field.textContent = error.message;
    toast(error.message);
  } finally {
    busy = false;
  }
}
export async function startApiSession(data) {
  const body = data.pathId
    ? { pathId: data.pathId, stepId: data.stepId }
    : { title: data.title, tagId: data.tagId || null };
  await apiRequest("/sessions", { method: "POST", body });
  await refreshState();
  go("session");
}
export function handleApiAction(action, id, stepId) {
  return perform(async () => {
    if (action === "delete-event") {
      if (!confirm("Hapus jadwal ini?")) return;
      await apiRequest("/events/" + id, { method: "DELETE" });
    }
    if (action === "delete-note") {
      if (!confirm("Hapus catatan ini?")) return;
      await apiRequest("/notes/" + id, { method: "DELETE" });
      dialog.close();
    }
    if (action === "continue-note") {
      const note = db.notes.find((note) => note.id === id);
      dialog.close();
      await startApiSession(note);
      return;
    }
    if (action === "tag-new") {
      const name = prompt("Nama folder / tag");
      if (!name?.trim()) return;
      await apiRequest("/tags", {
        method: "POST",
        body: { name: name.trim() },
      });
    }
    if (action === "delete-tag") {
      if (!confirm("Hapus folder? Catatan tetap disimpan.")) return;
      await apiRequest("/tags/" + id, { method: "DELETE" });
      await refreshState();
      go("notes");
      return;
    }
    if (action === "follow") {
      const path = await apiRequest(`/paths/${template.id}/start`, {
        method: "POST",
        body: {},
      });
      await refreshState();
      go("paths/" + path.id);
      return;
    }
    if (action === "delete-path") {
      if (!confirm("Hapus path? Catatan tetap disimpan tanpa folder.")) return;
      await apiRequest("/paths/" + id, { method: "DELETE" });
      await refreshState();
      go("paths");
      return;
    }
    if (action === "step") {
      await startApiSession({ pathId: id, stepId });
      return;
    }
    if (action === "pause" || action === "resume") {
      await sessionRequest(action);
      render();
      return;
    }
    if (action === "finish") {
      await sessionRequest("pause");
      go("finish");
      return;
    }
    if (action === "cancel-session") {
      if (!confirm("Batalkan sesi tanpa catatan?")) return;
      await apiRequest("/sessions/" + db.session.id, { method: "DELETE" });
      await refreshState();
      go("dashboard");
      return;
    }
    await refreshState();
    render();
  });
}
export function handleApiForm(form) {
  return perform(async () => {
    const data = Object.fromEntries(new FormData(form));
    if (form.id === "note-form") {
      const finish = form.dataset.finish === "true";
      const existing = db.notes.find((note) => note.id === form.dataset.id);
      const body = finish
        ? { content: data.content, understanding: data.understanding }
        : {
            title: data.title,
            studyDate: data.studyDate,
            durationSeconds:
              Number(data.hours || 0) * 3600 +
              Number(data.minutes || 0) * 60 +
              Number(data.seconds || 0),
            content: data.content,
            understanding: data.understanding,
          };
      if (!finish && !existing?.pathId) body.tagId = data.tagId || null;
      const url = finish
        ? `/sessions/${db.session.id}/finish`
        : existing
          ? "/notes/" + existing.id
          : "/notes";
      const note = await apiRequest(url, {
        method: existing && !finish ? "PATCH" : "POST",
        body,
      });
      try {
        localStorage.removeItem(
          finish
            ? "devlog-session-draft:" + db.session.id
            : draftKey(form.dataset.id),
        );
      } catch {}
      const index = db.notes.findIndex((item) => item.id === note.id);
      if (index < 0) db.notes.unshift(note);
      else db.notes[index] = note;
      if (finish) db.session = null;
      else form.dataset.id = note.id;
      let message = "Catatan tersimpan di MongoDB.";
      try {
        await refreshState();
      } catch {
        message += " Data lain gagal dimuat ulang. Muat ulang halaman untuk menyegarkan.";
      }
      toast(message);
      go("notes" + (note.tagId ? "/" + note.tagId : ""));
    } else if (form.id === "learn-form") await startApiSession(data);
    else if (form.id === "path-form") {
      const fd = new FormData(form),
        titles = fd.getAll("stepTitle"),
        goals = fd.getAll("stepGoal");
      const path = await apiRequest("/paths", {
        method: "POST",
        body: {
          title: data.title,
          description: data.description,
          deadline: data.deadline || null,
          steps: titles.map((title, index) => ({ title, goal: goals[index] })),
        },
      });
      await refreshState();
      go("paths/" + path.id);
    } else if (form.id === "event-form") {
      await apiRequest(
        "/events" + (form.dataset.id ? "/" + form.dataset.id : ""),
        { method: form.dataset.id ? "PATCH" : "POST", body: data },
      );
      await refreshState();
      dialog.close();
      render();
    } else if (form.id === "deadline-form") {
      await apiRequest("/paths/" + form.dataset.id, {
        method: "PATCH",
        body: { deadline: data.deadline || null },
      });
      await refreshState();
      dialog.close();
      render();
    }
  });
}
export function handleApiChecklist(element) {
  return perform(async () => {
    const [pathId, stepId] = element.dataset.check.split(":");
    try {
      await apiRequest(`/paths/${pathId}/steps/${stepId}`, {
        method: "PATCH",
        body: { completed: element.checked },
      });
    } catch (error) {
      element.checked = !element.checked;
      throw error;
    }
    await refreshState();
    render();
  });
}
export function handleApiNewTag(element) {
  return perform(async () => {
    const name = prompt("Nama tag / folder baru");
    if (!name?.trim()) {
      element.value = "";
      return;
    }
    try {
      let tag = db.tags.find(
        (tag) => tag.name.toLowerCase() === name.trim().toLowerCase(),
      );
      if (!tag)
        tag = await apiRequest("/tags", {
          method: "POST",
          body: { name: name.trim() },
        });
      await refreshState();
      element.innerHTML = tagOptions(tag.id);
      element.value = tag.id;
    } catch (error) {
      element.value = "";
      throw error;
    }
  });
}

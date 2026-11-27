import { db, persistDatabase, replaceDatabase } from "./storage.js";
import { day, uid } from "../utils.js";

export function saveNote({ noteId, finishSession, fields }) {
  const totalSeconds =
    Number(fields.hours || 0) * 3600 +
    Number(fields.minutes || 0) * 60 +
    Number(fields.seconds || 0);
  if (
    !fields.title.trim() ||
    !Number.isInteger(totalSeconds) ||
    totalSeconds <= 0 ||
    [fields.hours, fields.minutes, fields.seconds].some(
      (value) => Number(value) < 0,
    ) ||
    fields.studyDate > day()
  ) {
    return {
      ok: false,
      message: "Isi judul, tanggal valid, dan durasi lebih dari nol.",
    };
  }
  const existingNote = db.notes.find((note) => note.id === noteId);
  const session = finishSession ? db.session : null;
  if (finishSession && !session)
    return { ok: false, message: "Sesi tidak tersedia." };
  const note = {
    id: existingNote?.id || uid(),
    title: fields.title.trim(),
    tagId:
      session?.tagId ??
      (existingNote?.pathId ? existingNote.tagId : fields.tagId || null),
    studyDate: fields.studyDate,
    durationSeconds: totalSeconds,
    content: fields.content,
    understanding: fields.understanding,
    pathId: session?.pathId || existingNote?.pathId || null,
    stepId: session?.stepId || existingNote?.stepId || null,
    createdAt: existingNote?.createdAt || new Date().toISOString(),
  };
  const before = structuredClone(db);
  if (existingNote) Object.assign(existingNote, note);
  else db.notes.push(note);
  if (session) db.session = null;
  if (!persistDatabase()) {
    replaceDatabase(before);
    return {
      ok: false,
      message:
        "Penyimpanan gagal. Isi form dan sesi tetap tersedia; coba simpan lagi.",
    };
  }
  return { ok: true, note, finishedSession: Boolean(session) };
}

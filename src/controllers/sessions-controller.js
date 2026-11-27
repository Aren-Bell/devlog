import mongoose from "mongoose";
import { StudySession, LearningPath, Tag, Note } from "../models/index.js";
import {
  ApiError,
  fields,
  found,
  text,
  id,
  today,
  success,
} from "../utils/validation.js";
import { noteInput } from "../services/notes.js";
import {
  reconcileActive,
  changeSession,
  elapsedAt,
} from "../services/sessions.js";
export async function create(req, res) {
  fields(req.body, ["pathId", "stepId", "title", "tagId"]);
  await reconcileActive();
  if (await StudySession.exists({ activeKey: "personal" }))
    throw new ApiError(409, "Masih ada sesi aktif.");
  const now = new Date();
  let context;
  if (req.body.pathId) {
    fields(req.body, ["pathId", "stepId"]);
    const path = await found(LearningPath, req.body.pathId);
    if (path.isTemplate) throw new ApiError(409, "Ikuti path terlebih dahulu.");
    const step = path.steps.id(id(req.body.stepId));
    if (!step) throw new ApiError(404, "Langkah tidak ditemukan.");
    context = {
      title: step.title,
      goal: step.goal,
      pathId: path._id,
      stepId: step._id,
      tagId: path.tagId,
    };
    await LearningPath.updateOne(
      { _id: path._id },
      { $set: { hasStarted: true } },
    );
  } else {
    fields(req.body, ["title", "tagId"]);
    const tagId = req.body.tagId == null ? null : id(req.body.tagId);
    if (tagId && !(await Tag.exists({ _id: tagId })))
      throw new ApiError(404, "Tag tidak ditemukan.");
    context = { title: text(req.body.title, "Judul", 150), tagId };
  }
  const session = await StudySession.create({
    ...context,
    studyDate: today(),
    runningSince: now,
    lastHeartbeatAt: now,
    activeKey: "personal",
  });
  success(res, session, "Sesi dimulai", 201);
}
export async function active(req, res) {
  success(res, await reconcileActive());
}
async function getSession(req) {
  await reconcileActive();
  const session = await found(StudySession, req.params.id);
  if (session.status === "finished")
    throw new ApiError(409, "Sesi sudah selesai.");
  return session;
}
export async function pause(req, res) {
  fields(req.body || {}, [], { empty: true });
  let session = await getSession(req);
  if (session.status === "running")
    session = await changeSession(session, {
      status: "paused",
      elapsedSeconds: elapsedAt(session),
    });
  success(res, session, "Sesi dijeda");
}
export async function resume(req, res) {
  fields(req.body || {}, [], { empty: true });
  let session = await getSession(req);
  if (session.status === "paused") {
    const now = new Date();
    session = await changeSession(session, {
      status: "running",
      runningSince: now,
      lastHeartbeatAt: now,
    });
  }
  success(res, session, "Sesi dilanjutkan");
}
export async function heartbeat(req, res) {
  fields(req.body || {}, [], { empty: true });
  let session = await getSession(req);
  if (session.status === "running")
    session = await changeSession(session, { lastHeartbeatAt: new Date() });
  success(res, session, "Heartbeat diterima");
}
export async function finish(req, res) {
  fields(req.body, ["content", "understanding"]);
  await reconcileActive();
  const initial = await found(StudySession, req.params.id);
  const payload = await noteInput({
    title: initial.title,
    tagId: initial.tagId?.toString() || null,
    studyDate: initial.studyDate,
    durationSeconds: Math.max(1, initial.elapsedSeconds),
    content: req.body.content,
    understanding: req.body.understanding,
  });
  const note = await mongoose.connection.transaction(async (transaction) => {
    const session = await StudySession.findById(initial._id).session(
      transaction,
    );
    if (session.status === "finished") {
      const existing = await Note.findById(session.noteId).session(transaction);
      if (!existing) throw new ApiError(409, "Catatan sesi sudah dihapus.");
      return existing;
    }
    if (session.status !== "paused")
      throw new ApiError(409, "Jeda sesi sebelum menyimpan.");
    if (session.elapsedSeconds < 1)
      throw new ApiError(400, "Durasi sesi harus lebih dari nol.");
    const [note] = await Note.create(
      [
        {
          ...payload,
          title: session.title,
          tagId: session.tagId,
          durationSeconds: session.elapsedSeconds,
          pathId: session.pathId,
          stepId: session.stepId,
          sessionId: session._id,
        },
      ],
      { session: transaction },
    );
    session.status = "finished";
    session.activeKey = undefined;
    session.noteId = note._id;
    await session.save({ session: transaction });
    return note;
  });
  success(res, note, "Hasil sesi disimpan");
}
export async function remove(req, res) {
  const session = await getSession(req);
  await session.deleteOne();
  success(res, null, "Sesi dibatalkan");
}

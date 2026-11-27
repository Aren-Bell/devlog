import mongoose from "mongoose";
import { listSort } from "../utils/list-query.js";
import { searchFilter } from "../utils/search.js";
import { LearningPath, Tag, Note, StudySession } from "../models/index.js";
import {
  ApiError,
  fields,
  found,
  text,
  date,
  success,
  queryKeys,
} from "../utils/validation.js";
function stepsInput(steps) {
  if (!Array.isArray(steps) || !steps.length || steps.length > 100)
    throw new ApiError(400, "Path harus mempunyai 1 sampai 100 langkah.");
  return steps.map((step) => {
    fields(step, ["title", "goal"]);
    return {
      title: text(step.title, "Judul langkah", 150),
      goal: text(step.goal, "Target", 1000),
      completed: false,
    };
  });
}
async function createPath(data) {
  return mongoose.connection.transaction(async (session) => {
    const [path] = await LearningPath.create([data], { session });
    const [tag] = await Tag.create(
      [
        {
          name: path.title,
          nameKey: path.title.toLocaleLowerCase("id"),
          pathId: path._id,
        },
      ],
      { session },
    );
    path.tagId = tag._id;
    await path.save({ session });
    return path;
  });
}
export async function create(req, res) {
  fields(req.body, ["title", "description", "deadline", "steps"]);
  const path = await createPath({
    title: text(req.body.title, "Nama path", 80),
    description: text(req.body.description, "Deskripsi", 2000, {
      optional: true,
    }),
    deadline:
      req.body.deadline === undefined
        ? null
        : date(req.body.deadline, { nullable: true }),
    steps: stepsInput(req.body.steps),
  });
  success(res, path, "Path dibuat", 201);
}
export async function list(req, res) {
  queryKeys(req.query, ["type", "search", "origin", "sort"]);
  const type = req.query.type || "personal";
  if (!["template", "personal"].includes(type))
    throw new ApiError(400, "type harus template atau personal.");
  const origin = req.query.origin;
  if (origin && !["custom", "builtin"].includes(origin))
    throw new ApiError(400, "Asal path tidak valid.");
  const originFilter = origin === "custom"
    ? type === "template" ? { _id: { $in: [] } } : { sourceTemplateId: null }
    : origin === "builtin" && type === "personal" ? { sourceTemplateId: { $ne: null } } : {};
  const sort = listSort(req.query.sort, "createdAt");
  success(
    res,
    await LearningPath.find({
      isTemplate: type === "template",
      ...originFilter,
      ...searchFilter(req.query.search, ["title", "description", "steps.title", "steps.goal"]),
    }).sort(sort),
  );
}
export async function detail(req, res) {
  success(res, await found(LearningPath, req.params.id));
}
export async function start(req, res) {
  fields(req.body || {}, ["deadline"], { empty: true });
  const template = await found(LearningPath, req.params.id);
  if (!template.isTemplate)
    throw new ApiError(409, "Hanya template yang dapat diikuti.");
  const existing = await LearningPath.findOne({
    sourceTemplateId: template._id,
  });
  if (existing) return success(res, existing, "Path sudah diikuti");
  const deadline =
    req.body.deadline === undefined
      ? null
      : date(req.body.deadline, { nullable: true });
  let path;
  try {
    path = await createPath({
      title: template.title,
      description: template.description,
      sourceTemplateId: template._id,
      deadline,
      steps: template.steps.map((s) => ({
        title: s.title,
        goal: s.goal,
        completed: false,
      })),
    });
  } catch (error) {
    if (error.code === 11000) {
      const existing = await LearningPath.findOne({
        sourceTemplateId: template._id,
      });
      if (existing) return success(res, existing, "Path sudah diikuti");
    }
    throw error;
  }
  success(res, path, "Path diikuti", 201);
}
export async function update(req, res) {
  fields(req.body, ["description", "deadline", "steps"]);
  const path = await found(LearningPath, req.params.id);
  if (path.isTemplate) throw new ApiError(409, "Template terkunci.");
  if (
    path.sourceTemplateId &&
    ("description" in req.body || "steps" in req.body)
  )
    throw new ApiError(409, "Isi path bawaan terkunci.");
  if ("steps" in req.body) {
    if (path.hasStarted)
      throw new ApiError(409, "Struktur langkah terkunci setelah dipakai.");
    path.steps = stepsInput(req.body.steps);
  }
  if ("description" in req.body)
    path.description = text(req.body.description, "Deskripsi", 2000, {
      optional: true,
    });
  if ("deadline" in req.body)
    path.deadline = date(req.body.deadline, { nullable: true });
  await path.save();
  success(res, path, "Path diperbarui");
}
export async function updateStep(req, res) {
  fields(req.body, ["title", "goal", "completed"]);
  const path = await found(LearningPath, req.params.id);
  if (path.isTemplate) throw new ApiError(409, "Template terkunci.");
  const step = path.steps.id(req.params.stepId);
  if (!mongoose.isObjectIdOrHexString(req.params.stepId))
    throw new ApiError(400, "ID langkah tidak valid.");
  if (!step) throw new ApiError(404, "Langkah tidak ditemukan.");
  if (path.sourceTemplateId && ("title" in req.body || "goal" in req.body))
    throw new ApiError(409, "Isi path bawaan terkunci.");
  if ("title" in req.body)
    step.title = text(req.body.title, "Judul langkah", 150);
  if ("goal" in req.body) step.goal = text(req.body.goal, "Target", 1000);
  if ("completed" in req.body) {
    if (typeof req.body.completed !== "boolean")
      throw new ApiError(400, "completed harus boolean.");
    step.completed = req.body.completed;
  }
  await path.save();
  success(res, path, "Langkah diperbarui");
}
export async function remove(req, res) {
  const path = await found(LearningPath, req.params.id);
  if (path.isTemplate) throw new ApiError(409, "Template tidak dapat dihapus.");
  if (
    await StudySession.exists({
      activeKey: "personal",
      $or: [{ pathId: path._id }, { tagId: path.tagId }],
    })
  )
    throw new ApiError(409, "Selesaikan sesi aktif sebelum menghapus path.");
  await mongoose.connection.transaction(async (session) => {
    await Note.updateMany(
      { pathId: path._id },
      { $set: { pathId: null, stepId: null } },
      { session },
    );
    await Note.updateMany(
      { tagId: path.tagId },
      { $set: { tagId: null } },
      { session },
    );
    await StudySession.updateMany(
      { pathId: path._id },
      { $set: { pathId: null, stepId: null, tagId: null } },
      { session },
    );
    await Tag.deleteOne({ _id: path.tagId }, { session });
    await LearningPath.deleteOne({ _id: path._id }, { session });
  });
  success(res, null, "Path dihapus; catatan dipertahankan");
}

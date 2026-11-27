import { Tag, Note, StudySession } from "../models/index.js";
import { fields, found, success, text, ApiError } from "../utils/validation.js";
export async function createTag(name, pathId = null) {
  name = text(name, "Nama tag", 80);
  return Tag.create({ name, nameKey: name.toLocaleLowerCase("id"), pathId });
}
export async function create(req, res) {
  fields(req.body, ["name"]);
  success(res, await createTag(req.body.name), "Folder dibuat", 201);
}
export async function list(req, res) {
  success(res, await Tag.find().sort({ name: 1 }));
}
export async function remove(req, res) {
  const tag = await found(Tag, req.params.id);
  if (tag.pathId)
    throw new ApiError(409, "Hapus tag path melalui path terkait.");
  await Note.updateMany({ tagId: tag._id }, { $set: { tagId: null } });
  await StudySession.updateMany({ tagId: tag._id }, { $set: { tagId: null } });
  await tag.deleteOne();
  success(res, null, "Folder dihapus; catatan dipertahankan");
}

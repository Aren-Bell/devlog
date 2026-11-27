import { Note } from "../models/index.js";
import { searchFilter } from "../utils/search.js";
import { dateFilter, listSort } from "../utils/list-query.js";
import {
  fields,
  found,
  id,
  queryKeys,
  success,
  ApiError,
} from "../utils/validation.js";
import { NOTE_FIELDS, noteInput } from "../services/notes.js";
export async function create(req, res) {
  fields(req.body, NOTE_FIELDS);
  success(
    res,
    await Note.create(await noteInput(req.body)),
    "Catatan dibuat",
    201,
  );
}
export async function list(req, res) {
  queryKeys(req.query, ["tagId", "untagged", "understanding", "search", "from", "to", "sort"]);
  const filter = { ...searchFilter(req.query.search, ["title", "content"]), ...dateFilter(req.query, "studyDate") };
  if (req.query.tagId && req.query.untagged === "true")
    throw new ApiError(400, "Filter tagId dan untagged bertentangan.");
  if (req.query.tagId) filter.tagId = id(req.query.tagId);
  if (req.query.untagged !== undefined) {
    if (!["true", "false"].includes(req.query.untagged))
      throw new ApiError(400, "untagged harus true/false.");
    if (req.query.untagged === "true") filter.tagId = null;
    else if (!req.query.tagId) filter.tagId = { $ne: null };
  }
  if (req.query.understanding) {
    if (
      !["belum_paham", "perlu_latihan", "sudah_paham"].includes(
        req.query.understanding,
      )
    )
      throw new ApiError(400, "Status tidak valid.");
    filter.understanding = req.query.understanding;
  }
  const sort = listSort(req.query.sort, "studyDate");
  success(res, await Note.find(filter).sort(sort));
}
export async function detail(req, res) {
  success(res, await found(Note, req.params.id));
}
export async function update(req, res) {
  fields(req.body, NOTE_FIELDS);
  const note = await found(Note, req.params.id);
  if (note.pathId && "tagId" in req.body)
    throw new ApiError(409, "Tag catatan dari path terkunci.");
  Object.assign(note, await noteInput(req.body, { partial: true }));
  await note.save();
  success(res, note, "Catatan diperbarui");
}
export async function remove(req, res) {
  const note = await found(Note, req.params.id);
  await note.deleteOne();
  success(res, null, "Catatan dihapus");
}

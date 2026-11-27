import { Tag } from "../models/index.js";
import { ApiError, id, text, date } from "../utils/validation.js";
export const NOTE_FIELDS = [
  "title",
  "tagId",
  "studyDate",
  "durationSeconds",
  "content",
  "understanding",
];
export async function noteInput(body, { partial = false } = {}) {
  const result = {};
  for (const key of NOTE_FIELDS) {
    if (partial && !(key in body)) continue;
    const value = body[key];
    if (key === "title") result.title = text(value, "Judul", 150);
    if (key === "tagId") {
      result.tagId = value == null ? null : id(value);
      if (result.tagId && !(await Tag.exists({ _id: result.tagId })))
        throw new ApiError(404, "Tag tidak ditemukan.");
    }
    if (key === "studyDate") result.studyDate = date(value, { pastOnly: true });
    if (key === "durationSeconds") {
      if (!Number.isSafeInteger(value) || value <= 0)
        throw new ApiError(400, "Durasi harus integer positif dalam detik.");
      result.durationSeconds = value;
    }
    if (key === "content")
      result.content = text(value, "Catatan", 20000, { optional: true });
    if (key === "understanding") {
      if (!["belum_paham", "perlu_latihan", "sudah_paham"].includes(value))
        throw new ApiError(400, "Status pemahaman tidak valid.");
      result.understanding = value;
    }
  }
  return result;
}

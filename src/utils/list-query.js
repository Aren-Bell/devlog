import { ApiError, date } from "./validation.js";

export function dateFilter(query, field) {
  const range = {};
  if (query.from) range.$gte = date(query.from);
  if (query.to) range.$lte = date(query.to);
  if (query.from && query.to && query.from > query.to)
    throw new ApiError(400, "Tanggal awal harus sebelum atau sama dengan tanggal akhir.");
  return Object.keys(range).length ? { [field]: range } : {};
}

export function listSort(value, field, direction = -1) {
  if (!value) return { [field]: direction, ...(field === "studyDate" ? { createdAt: -1 } : {}) };
  const sorts = {
    newest: { [field]: -1, _id: -1 },
    oldest: { [field]: 1, _id: 1 },
    title: { title: 1, _id: 1 },
  };
  if (!Object.hasOwn(sorts, value)) throw new ApiError(400, "Urutan tidak valid.");
  return sorts[value];
}

import mongoose from "mongoose";
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function id(value) {
  if (typeof value !== "string" || !mongoose.isObjectIdOrHexString(value))
    throw new ApiError(400, "ID tidak valid.");
  return value;
}
export function fields(body, allowed, { empty = false } = {}) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    (!empty && !Object.keys(body).length)
  )
    throw new ApiError(400, "Body wajib berupa object yang tidak kosong.");
  if (Object.keys(body).some((k) => !allowed.includes(k)))
    throw new ApiError(400, "Ada field yang tidak diizinkan.");
  return body;
}
export function text(value, name, max, { optional = false } = {}) {
  if (optional && value === undefined) return "";
  if (
    typeof value !== "string" ||
    value.length > max ||
    (!optional && !value.trim())
  )
    throw new ApiError(400, `${name} tidak valid (maksimal ${max} karakter).`);
  return value.trim();
}
export function date(value, { nullable = false, pastOnly = false } = {}) {
  if (nullable && (value === null || value === "")) return null;
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value ||
    (pastOnly && value > today())
  )
    throw new ApiError(400, "Tanggal tidak valid.");
  return value;
}
export function monthRange(value) {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
    throw new ApiError(400, "month harus YYYY-MM.");
  return {
    start: value + "-01",
    end: new Date(
      Date.UTC(Number(value.slice(0, 4)), Number(value.slice(5)), 1),
    )
      .toISOString()
      .slice(0, 10),
  };
}
export function queryKeys(query, allowed) {
  if (
    Object.keys(query).some((k) => !allowed.includes(k)) ||
    Object.values(query).some((v) => typeof v !== "string")
  )
    throw new ApiError(400, "Query tidak valid.");
}
export async function found(model, value) {
  const document = await model.findById(id(value));
  if (!document) throw new ApiError(404, "Data tidak ditemukan.");
  return document;
}
export function success(res, data, message = "Berhasil", status = 200) {
  return res.status(status).json({ data, message });
}
export function endpoint(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res);
    } catch (error) {
      next(error);
    }
  };
}

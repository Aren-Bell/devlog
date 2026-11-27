import { text } from "./validation.js";

export function searchFilter(value, fields) {
  const search = text(value, "Pencarian", 150, { optional: true });
  if (!search) return {};
  const literal = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return {
    $or: fields.map((field) => ({
      [field]: { $regex: literal, $options: "i" },
    })),
  };
}

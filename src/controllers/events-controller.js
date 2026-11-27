import { CalendarEvent } from "../models/index.js";
import { searchFilter } from "../utils/search.js";
import { dateFilter, listSort } from "../utils/list-query.js";
import {
  fields,
  found,
  text,
  date,
  monthRange,
  queryKeys,
  success,
  ApiError,
} from "../utils/validation.js";
function input(body, partial = false) {
  const data = {};
  if (!partial || "title" in body) data.title = text(body.title, "Judul", 150);
  if (!partial || "date" in body) data.date = date(body.date);
  if (!partial || "type" in body) {
    if (!["schedule", "deadline"].includes(body.type))
      throw new ApiError(400, "Jenis event tidak valid.");
    data.type = body.type;
  }
  if (!partial || "description" in body)
    data.description = text(body.description, "Keterangan", 2000, {
      optional: true,
    });
  return data;
}
export async function create(req, res) {
  fields(req.body, ["title", "date", "type", "description"]);
  success(
    res,
    await CalendarEvent.create(input(req.body)),
    "Jadwal dibuat",
    201,
  );
}
export async function list(req, res) {
  queryKeys(req.query, ["month", "type", "search", "from", "to", "sort"]);
  const filter = { ...searchFilter(req.query.search, ["title", "description"]), ...dateFilter(req.query, "date") };
  if (req.query.month) {
    const { start, end } = monthRange(req.query.month);
    filter.date = { ...filter.date, $gte: filter.date?.$gte > start ? filter.date.$gte : start, $lt: end };
  }
  if (req.query.type) {
    if (!["schedule", "deadline"].includes(req.query.type))
      throw new ApiError(400, "Jenis event tidak valid.");
    filter.type = req.query.type;
  }
  const sort = listSort(req.query.sort, "date", 1);
  success(res, await CalendarEvent.find(filter).sort(sort));
}
export async function detail(req, res) {
  success(res, await found(CalendarEvent, req.params.id));
}
export async function update(req, res) {
  fields(req.body, ["title", "date", "type", "description"]);
  const event = await found(CalendarEvent, req.params.id);
  Object.assign(event, input(req.body, true));
  await event.save();
  success(res, event, "Jadwal diperbarui");
}
export async function remove(req, res) {
  await (await found(CalendarEvent, req.params.id)).deleteOne();
  success(res, null, "Jadwal dihapus");
}

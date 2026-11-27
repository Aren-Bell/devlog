import { db } from "./storage.js";
import { day } from "../utils.js";
export const calendar = {
  month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  selected: day(),
};
export function eventsForCalendar() {
  return [
    ...db.notes.map((n) => ({
      date: n.studyDate,
      title: n.title,
      type: "Riwayat belajar",
    })),
    ...db.events.map((e) => ({
      ...e,
      type: e.type === "schedule" ? "Jadwal belajar" : "Tenggat",
    })),
    ...db.paths
      .filter((p) => p.deadline)
      .map((p) => ({ date: p.deadline, title: p.title, type: "Tenggat path" })),
  ];
}
export function upcomingDeadlines() {
  return [
    ...db.events
      .filter((e) => e.type === "deadline")
      .map((e) => ({ ...e, type: "Tenggat" })),
    ...db.paths
      .filter((p) => p.deadline && !p.steps.every((s) => s.completed))
      .map((p) => ({ date: p.deadline, title: p.title, type: "Tenggat path" })),
  ]
    .filter((e) => e.date >= day())
    .sort((a, b) => a.date.localeCompare(b.date));
}

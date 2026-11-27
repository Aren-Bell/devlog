import { Note, LearningPath, CalendarEvent } from "../models/index.js";
import { monthRange, queryKeys, success, today } from "../utils/validation.js";
import { reconcileActive } from "../services/sessions.js";
export async function calendar(req, res) {
  queryKeys(req.query, ["month"]);
  const { start, end } = monthRange(req.query.month);
  const range = { $gte: start, $lt: end };
  const [notes, paths, events] = await Promise.all([
    Note.find({ studyDate: range }),
    LearningPath.find({ isTemplate: false, deadline: range }),
    CalendarEvent.find({ date: range }),
  ]);
  const items = [
    ...notes.map((n) => ({
      id: n.id,
      date: n.studyDate,
      title: n.title,
      type: "study",
    })),
    ...paths.map((p) => ({
      id: p.id,
      date: p.deadline,
      title: p.title,
      type: "path_deadline",
    })),
    ...events.map((e) => ({
      id: e.id,
      date: e.date,
      title: e.title,
      type: e.type,
    })),
  ].sort(
    (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title),
  );
  success(res, items);
}
export async function dashboard(req, res) {
  queryKeys(req.query, []);
  const activeSession = await reconcileActive();
  const [notes, paths, events] = await Promise.all([
    Note.find().sort({ createdAt: -1 }).limit(3),
    LearningPath.find({ isTemplate: false, deadline: { $ne: null } }),
    CalendarEvent.find({ type: "deadline" }),
  ]);
  const due = [
    ...paths
      .filter((p) => !p.steps.every((s) => s.completed))
      .map((p) => ({
        id: p.id,
        title: p.title,
        date: p.deadline,
        type: "path_deadline",
      })),
    ...events.map((e) => ({
      id: e.id,
      title: e.title,
      date: e.date,
      type: "deadline",
    })),
  ];
  success(res, {
    activeSession,
    recentActivities: notes,
    upcomingDeadlines: due
      .filter((e) => e.date >= today())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3),
    overdueDeadlines: due
      .filter((e) => e.date < today())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3),
  });
}

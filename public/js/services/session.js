import { db, persistDatabase } from "./storage.js";
import { uid, day } from "../utils.js";
export function elapsed() {
  const session = db.session;
  return session
    ? session.elapsed +
        (session.status === "running"
          ? Math.floor((Date.now() - session.runningSince) / 1000)
          : 0)
    : 0;
}
export function createSession(data) {
  if (db.session) return false;
  db.session = {
    ...data,
    id: uid(),
    studyDate: day(),
    elapsed: 0,
    status: "running",
    runningSince: Date.now(),
  };
  return true;
}
export function pauseSession() {
  if (db.session?.status !== "running") return true;
  db.session.elapsed = elapsed();
  db.session.status = "paused";
  return persistDatabase();
}

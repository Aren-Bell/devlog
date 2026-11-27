import { StudySession } from "../models/index.js";
import { ApiError } from "../utils/validation.js";
export const HEARTBEAT_TIMEOUT_MS = 6 * 60 * 1000;
export function elapsedAt(session, at = new Date()) {
  return (
    session.elapsedSeconds +
    (session.status === "running"
      ? Math.max(0, Math.floor((at - session.runningSince) / 1000))
      : 0)
  );
}
export async function reconcileActive() {
  const session = await StudySession.findOne({ activeKey: "personal" });
  if (!session) return null;
  if (
    session.status === "running" &&
    Date.now() - session.lastHeartbeatAt.getTime() > HEARTBEAT_TIMEOUT_MS
  ) {
    const at =
      session.lastHeartbeatAt > session.runningSince
        ? session.lastHeartbeatAt
        : session.runningSince;
    await StudySession.updateOne(
      { _id: session._id, status: "running", updatedAt: session.updatedAt },
      { $set: { status: "paused", elapsedSeconds: elapsedAt(session, at) } },
    );
    return StudySession.findById(session._id);
  }
  return session;
}
export async function changeSession(session, change) {
  const updated = await StudySession.findOneAndUpdate(
    { _id: session._id, updatedAt: session.updatedAt },
    { $set: change },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated)
    throw new ApiError(409, "Sesi berubah. Muat ulang lalu coba lagi.");
  return updated;
}

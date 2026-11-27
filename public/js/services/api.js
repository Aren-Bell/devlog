import { db, replaceDatabase, apiEnabled } from "./storage.js";
import { template } from "../data/backend-path.js";
export async function apiRequest(
  path,
  { method = "GET", body, keepalive = false } = {},
) {
  const response = await fetch(window.DEVLOG_API + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive,
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Respons server tidak valid.");
  }
  if (!response.ok) throw new Error(result.message || "Request gagal.");
  return result.data;
}
export function normalizeSession(session) {
  return session
    ? {
        ...session,
        elapsed: session.elapsedSeconds,
        runningSince: session.runningSince
          ? new Date(session.runningSince).getTime()
          : null,
      }
    : null;
}
export async function refreshState() {
  const [notes, tags, paths, events, session, templates] = await Promise.all(
    [
      "/notes",
      "/tags",
      "/paths?type=personal",
      "/events",
      "/sessions/active",
      "/paths?type=template",
    ].map((path) => apiRequest(path)),
  );
  if (templates[0]) Object.assign(template, templates[0]);
  replaceDatabase({
    notes,
    tags,
    paths,
    events,
    session: normalizeSession(session),
  });
}
export async function sessionRequest(action) {
  if (!db.session) throw new Error("Sesi tidak tersedia.");
  const session = await apiRequest(`/sessions/${db.session.id}/${action}`, {
    method: "PATCH",
    body: {},
  });
  db.session = normalizeSession(session);
  return db.session;
}
export function pauseOnExit() {
  if (apiEnabled && db.session?.status === "running")
    apiRequest(`/sessions/${db.session.id}/pause`, {
      method: "PATCH",
      body: {},
      keepalive: true,
    }).catch(() => {});
}

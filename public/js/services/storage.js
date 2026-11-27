export const apiEnabled = Boolean(window.DEVLOG_API);
export let db;
try {
  db = JSON.parse(localStorage.getItem("devlog-ui"));
} catch {}
if (apiEnabled) db = null;
db ??= { notes: [], tags: [], paths: [], events: [], session: null };
export function persistDatabase() {
  if (apiEnabled) return true;
  try {
    localStorage.setItem("devlog-ui", JSON.stringify(db));
    return true;
  } catch {
    return false;
  }
}
export function replaceDatabase(value) {
  db = value;
}

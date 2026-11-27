export let db;
try {
  db = JSON.parse(localStorage.getItem("devlog-ui"));
} catch {}
db ??= { notes: [], tags: [], paths: [], events: [], session: null };
export function persistDatabase() {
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

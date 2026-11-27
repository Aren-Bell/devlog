import { db, persistDatabase, replaceDatabase } from "./services/storage.js";
export { db, replaceDatabase };
import { $, esc } from "./utils.js";
export { $, esc, uid, day, dateText, duration } from "./utils.js";
export function $$(s) {
  return [...document.querySelectorAll(s)];
}
export const main = $("#main"),
  dialog = $("#dialog");
export function go(page) {
  location.hash = page;
}
export function save() {
  if (persistDatabase()) return true;
  toast(
    "Penyimpanan browser gagal. Jangan tutup halaman sebelum menyalin catatan.",
  );
  return false;
}
export function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("visible");
  setTimeout(() => $("#toast").classList.remove("visible"), 4000);
}
export const tagName = (id) =>
  db.tags.find((t) => t.id === id)?.name || "Tanpa folder";
export const statusLabel = {
  belum_paham: "Belum paham",
  perlu_latihan: "Perlu latihan",
  sudah_paham: "Sudah paham",
};
export function heading(title, sub, action = "") {
  return /* HTML */ `<div class="intro">
    <div>
      <p class="eyebrow">Ruang personal / ${esc(title)}</p>
      <h1>${esc(title)}</h1>
      <p class="sub">${sub}</p>
    </div>
    ${action}
  </div>`;
}
export function button(label, action, cls = "") {
  return /* HTML */ `<button
    type="button"
    class="${cls}"
    data-action="${action}"
  >
    ${label}
  </button>`;
}
export function modal(html) {
  $("#dialog-body").innerHTML = html;
  dialog.showModal();
}
export function empty(t) {
  return /* HTML */ `<div class="empty">${t}</div>`;
}
export function draftKey(noteId) {
  return noteId ? "devlog-draft:" + noteId : "devlog-draft";
}

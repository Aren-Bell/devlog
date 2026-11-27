import { save, toast, go } from "../shared.js";
import { createSession, pauseSession } from "../services/session.js";
export function startSession(data) {
  if (!createSession(data))
    toast("Selesaikan atau batalkan sesi aktif terlebih dahulu.");
  else save();
  go("session");
}
export function pause() {
  if (!pauseSession())
    toast(
      "Penyimpanan browser gagal. Jangan tutup halaman sebelum menyalin catatan.",
    );
}

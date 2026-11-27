export const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
export const uid = () => crypto.randomUUID(),
  day = (d = new Date()) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d),
  dateText = (s) =>
    new Date(s + "T12:00:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  duration = (n) =>
    [Math.floor(n / 3600), Math.floor((n % 3600) / 60), Math.floor(n % 60)]
      .map((v) => String(v).padStart(2, "0"))
      .join(":");

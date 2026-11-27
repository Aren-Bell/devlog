export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status || 500,
    message = error.message,
    errors;
  if (error.code === 11000) {
    status = 409;
    message = "Data sudah ada atau masih ada sesi aktif.";
  }
  if (
    ["ValidationError", "CastError", "StrictModeError"].includes(error.name)
  ) {
    status = 400;
    message = "Data tidak valid.";
    if (error.errors)
      errors = Object.fromEntries(
        Object.entries(error.errors).map(([key]) => [
          key,
          "Nilai tidak valid.",
        ]),
      );
  }
  if (error.type === "entity.parse.failed") {
    status = 400;
    message = "JSON tidak valid.";
  }
  if (status >= 500) {
    console.error("Request gagal:", error.name);
    message = "Kesalahan server. Coba lagi nanti.";
  }
  res.status(status).json({ message, ...(errors ? { errors } : {}) });
}

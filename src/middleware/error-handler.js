export function handleError(error, response) {
  const missing = error.code === "ENOENT" || error.code === "EISDIR";
  const malformed = error instanceof URIError;
  const status = missing ? 404 : malformed ? 400 : 500;
  if (status === 500) console.error("Gagal melayani request:", error.message);
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(
    missing
      ? "Tidak ditemukan"
      : malformed
        ? "URL tidak valid"
        : "Kesalahan server",
  );
}

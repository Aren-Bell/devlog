import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { PUBLIC_DIRECTORY, CONTENT_TYPES } from "../config/server.js";
export async function servePublicFile(pathname, response) {
  const root = resolve(PUBLIC_DIRECTORY);
  const file = resolve(root, "." + pathname);
  if (!file.startsWith(root + sep)) {
    response.writeHead(403);
    response.end();
    return;
  }
  const data = await readFile(file);
  response.writeHead(200, {
    "Content-Type": CONTENT_TYPES[extname(file)] || "application/octet-stream",
  });
  response.end(data);
}

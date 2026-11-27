import { fileURLToPath } from "node:url";
export const HOST = "127.0.0.1";
export const PORT = Number(process.env.PORT || 3000);
export const PUBLIC_DIRECTORY = fileURLToPath(
  new URL("../../public/", import.meta.url),
);
export const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

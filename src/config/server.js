import { fileURLToPath } from "node:url";
export const PUBLIC_DIRECTORY = fileURLToPath(
  new URL("../../public/", import.meta.url),
);

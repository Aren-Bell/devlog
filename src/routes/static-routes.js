import { servePublicFile } from "../controllers/static-controller.js";
export async function routeRequest(request, response) {
  const pathname = decodeURIComponent(
    new URL(request.url, "http://localhost").pathname,
  );
  await servePublicFile(pathname === "/" ? "/index.html" : pathname, response);
}

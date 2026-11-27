import { routeRequest } from "./routes/static-routes.js";
import { handleError } from "./middleware/error-handler.js";
export async function app(request, response) {
  try {
    await routeRequest(request, response);
  } catch (error) {
    handleError(error, response);
  }
}

import { Router } from "express";
import { endpoint, success } from "../utils/validation.js";
import * as notes from "../controllers/notes-controller.js";
import * as tags from "../controllers/tags-controller.js";
import * as paths from "../controllers/paths-controller.js";
import * as events from "../controllers/events-controller.js";
import * as sessions from "../controllers/sessions-controller.js";
import * as dashboard from "../controllers/dashboard-controller.js";
const router = Router();
router.get("/health", (req, res) => success(res, { status: "ok" }));
for (const [name, controller] of [
  ["notes", notes],
  ["tags", tags],
  ["paths", paths],
  ["events", events],
]) {
  router.get("/" + name, endpoint(controller.list));
  router.post("/" + name, endpoint(controller.create));
  if (controller.detail)
    router.get("/" + name + "/:id", endpoint(controller.detail));
  if (controller.update)
    router.patch("/" + name + "/:id", endpoint(controller.update));
  router.delete("/" + name + "/:id", endpoint(controller.remove));
}
router.post("/paths/:id/start", endpoint(paths.start));
router.patch("/paths/:id/steps/:stepId", endpoint(paths.updateStep));
router.post("/sessions", endpoint(sessions.create));
router.get("/sessions/active", endpoint(sessions.active));
for (const [action, handler] of [
  ["pause", sessions.pause],
  ["resume", sessions.resume],
  ["heartbeat", sessions.heartbeat],
])
  router.patch("/sessions/:id/" + action, endpoint(handler));
router.post("/sessions/:id/finish", endpoint(sessions.finish));
router.delete("/sessions/:id", endpoint(sessions.remove));
router.get("/calendar", endpoint(dashboard.calendar));
router.get("/dashboard", endpoint(dashboard.dashboard));
export default router;

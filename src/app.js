import express from "express";
import apiRoutes from "./routes/api-routes.js";
import { handleError } from "./middleware/error-handler.js";
import { PUBLIC_DIRECTORY } from "./config/server.js";
export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "128kb" }));
app.get("/config.js", (req, res) =>
  res.type("application/javascript").send("window.DEVLOG_API = '/api';"),
);
app.use("/api", apiRoutes);
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Endpoint tidak ditemukan." }),
);
app.use(express.static(PUBLIC_DIRECTORY));
app.use((req, res) => res.status(404).json({ message: "Tidak ditemukan." }));
app.use(handleError);

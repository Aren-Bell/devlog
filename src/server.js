import http from "node:http";
import { app } from "./app.js";
import { HOST, PORT } from "./config/server.js";
http
  .createServer(app)
  .listen(PORT, HOST, () => console.log(`DevLog UI: http://${HOST}:${PORT}`));

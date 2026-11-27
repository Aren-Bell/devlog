import { loadEnvironment, connectDatabase } from "./config/database.js";
import mongoose from "mongoose";
import { seedPath } from "./scripts/seed-path.js";
import { models } from "./models/index.js";
loadEnvironment();
try {
  await connectDatabase();
  await Promise.all(models.map((model) => model.init()));
  await seedPath();
  const { app } = await import("./app.js");
  const host = process.env.HOST || "127.0.0.1",
    port = Number(process.env.PORT || 3000);
  const server = app.listen(port, host, () =>
    console.log(`DevLog API & UI: http://${host}:${port}`),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () =>
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      }),
    );
} catch (error) {
  console.error(
    "Startup gagal:",
    error.name,
    "Periksa konfigurasi, autentikasi, dan Network Access Atlas.",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
}

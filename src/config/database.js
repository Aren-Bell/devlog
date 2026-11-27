import dns from "node:dns";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

export function loadEnvironment() {
  dotenv.config({
    path: fileURLToPath(new URL("../../.env", import.meta.url)),
    quiet: true,
  });
  dotenv.config({
    path: fileURLToPath(
      new URL("../../atlas-credentials.env", import.meta.url),
    ),
    quiet: true,
  });
  dotenv.config({
    path: fileURLToPath(
      new URL("../../../atlas-credentials.env", import.meta.url),
    ),
    quiet: true,
  });
}
export async function connectDatabase({ dbName } = {}) {
  loadEnvironment();
  if (process.env.DNS_SERVERS)
    dns.setServers(
      process.env.DNS_SERVERS.split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    );
  dbName ||= process.env.MONGODB_DB || "devlog";
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI belum diatur.");
  mongoose.set("bufferCommands", false);
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName,
    serverSelectionTimeoutMS: 10000,
  });
  return mongoose.connection;
}

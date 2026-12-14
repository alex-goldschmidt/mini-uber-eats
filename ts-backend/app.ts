import express from "express";
import cors from "cors";
import type Database from "better-sqlite3";
import { createRoutes } from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";

export function createApp(db: Database.Database) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/api", createRoutes(db));
  app.use(errorHandler);
  return app;
}

import type Database from "better-sqlite3";
import { getDatabaseSnapshot } from "../services/database.service.js";
import { databaseQuerySchema } from "../models/pagination.js";
import { parseQuery } from "../middleware/parse-query.js";
import { wrapController } from "./wrap-controller.js";

export function createDatabaseController(db: Database.Database) {
  return {
    get: wrapController((req, res) => {
      const query = parseQuery(databaseQuerySchema, req.query);
      res.json(getDatabaseSnapshot(db, query));
    }),
  };
}

import type Database from "better-sqlite3";
import { getDatabaseSnapshot } from "../services/database.service.js";
import { validateDatabaseQuery } from "../validation/query.js";
import { wrapController } from "./wrap-controller.js";

export function createDatabaseController(db: Database.Database) {
  return {
    get: wrapController((req, res) => {
      const query = validateDatabaseQuery(req.query);
      res.json(getDatabaseSnapshot(db, query));
    }),
  };
}

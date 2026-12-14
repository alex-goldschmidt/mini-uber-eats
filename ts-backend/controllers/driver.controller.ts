import type Database from "better-sqlite3";
import { listDrivers } from "../services/driver.service.js";
import { listQuerySchema } from "../models/pagination.js";
import { parseQuery } from "../middleware/parse-query.js";
import { wrapController } from "./wrap-controller.js";

export function createDriverController(db: Database.Database) {
  return {
    list: wrapController((req, res) => {
      const query = parseQuery(listQuerySchema, req.query);
      res.json(listDrivers(db, query));
    }),
  };
}

import type Database from "better-sqlite3";
import { listDrivers } from "../services/driver.service.js";
import { validateListQuery } from "../validation/query.js";
import { wrapController } from "./wrap-controller.js";

export function createDriverController(db: Database.Database) {
  return {
    list: wrapController((req, res) => {
      const query = validateListQuery(req.query);
      res.json(listDrivers(db, query));
    }),
  };
}

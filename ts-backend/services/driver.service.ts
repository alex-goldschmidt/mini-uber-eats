import type Database from "better-sqlite3";
import { countRowSchema } from "../entities/metadata.js";
import { driverPageSchema, type DriverPage } from "../models/driver.js";
import type { ListQuery } from "../models/pagination.js";
import { listOrderBy, offset, pagination } from "./pagination.js";

export function listDrivers(db: Database.Database, query: ListQuery): DriverPage {
  return db.transaction(() => {
    const rows = db.prepare(`SELECT id, name, balance FROM drivers ORDER BY ${listOrderBy(query)} LIMIT ? OFFSET ?`)
      .all(query.size, offset(query));
    const { count } = countRowSchema.parse(db.prepare("SELECT COUNT(*) AS count FROM drivers").get());
    return driverPageSchema.parse({ items: rows, pagination: pagination(query, count) });
  })();
}

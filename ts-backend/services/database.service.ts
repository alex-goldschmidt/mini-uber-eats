import type Database from "better-sqlite3";
import { countRowSchema, namedRowsSchema } from "../entities/metadata.js";
import { databaseSnapshotSchema, type DatabaseSnapshot } from "../models/database.js";
import type { PaginationQuery } from "../models/pagination.js";
import { offset, pagination, sortDirection } from "./pagination.js";

// These identifiers come exclusively from SQLite's catalog, never query input.
function quoteIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

export function getDatabaseSnapshot(db: Database.Database, query: PaginationQuery): DatabaseSnapshot {
  return db.transaction(() => {
    const tableNames = namedRowsSchema.parse(db.prepare(
      "SELECT name FROM sqlite_master WHERE type = ? ORDER BY name"
    ).all("table"));
    const tables = tableNames.map(({ name }) => {
      const identifier = quoteIdentifier(name);
      const columns = namedRowsSchema.parse(db.prepare(
        "SELECT name FROM pragma_table_info(?) ORDER BY cid"
      ).all(name)).map((column) => column.name);
      // All columns give a stable order for distinguishable rows in a generic viewer.
      const orderBy = columns.map(column => `${quoteIdentifier(column)} ${sortDirection(query)}`).join(", ");
      const rows = db.prepare(`SELECT * FROM ${identifier} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
        .all(query.size, offset(query));
      const { count } = countRowSchema.parse(db.prepare(`SELECT COUNT(*) AS count FROM ${identifier}`).get());
      return { name, columns, rows, pagination: pagination(query, count) };
    });
    return databaseSnapshotSchema.parse({ tables });
  })();
}

import { HTTP_STATUS } from "../../shared/http-status.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../app.js";
import { createDatabase } from "../database.js";
import { listQuerySchema, databaseQuerySchema } from "../models/pagination.js";
import { customerPageSchema } from "../models/customer.js";
import { databaseSnapshotSchema } from "../models/database.js";
import { listCustomers } from "../services/customer.service.js";
import { listDrivers } from "../services/driver.service.js";
import { getDatabaseSnapshot } from "../services/database.service.js";

test("pagination, sorting, totals and out-of-range pages", () => {
  const db = createDatabase(":memory:");
  try {
    const page = listCustomers(db, listQuerySchema.parse({ page: "2", size: "1", sortBy: "balance", order: "desc" }));
    assert.deepEqual(page.items, [{ id: 3, name: "Charlie", balance: 75 }]);
    assert.deepEqual(page.pagination, { page: 2, size: 1, total: 3, totalPages: 3 });
    assert.deepEqual(listCustomers(db, listQuerySchema.parse({ page: "10" })).items, []);
    assert.equal(listDrivers(db, listQuerySchema.parse({ sortBy: "name", order: "desc" })).items[0]?.name, "Eve");
    // Equal sort values must still give deterministic, non-overlapping pages.
    db.prepare("UPDATE customers SET balance = ?").run(50);
    const first = listCustomers(db, listQuerySchema.parse({ size: "2", sortBy: "balance" }));
    const second = listCustomers(db, listQuerySchema.parse({ size: "2", page: "2", sortBy: "balance" }));
    assert.deepEqual([...first.items, ...second.items].map(row => row.id), [1, 2, 3]);
  } finally { db.close(); }
});

test("invalid query values and injection attempts are rejected", () => {
  for (const query of [
    { page: "0" }, { page: "-1" }, { page: "1.5" }, { page: "1e2" },
    { size: "101" }, { size: "" }, { size: ["1", "2"] }, { size: { value: "1" } },
    { page: "9007199254740991", size: "100" }, { unexpected: "x" },
    { size: "1; DROP TABLE customers;--" },
    { sortBy: "name; DROP TABLE customers;--" }, { order: "asc; DROP TABLE drivers;--" },
  ]) assert.equal(listQuerySchema.safeParse(query).success, false, JSON.stringify(query));
  assert.deepEqual(listQuerySchema.parse({}), { page: 1, size: 20, sortBy: "id", order: "asc" });
});

test("database viewer bounds rows, counts empty tables and quotes catalog identifiers", () => {
  const db = createDatabase(":memory:");
  try {
    db.exec('CREATE TABLE "odd""table" ("odd""column" TEXT)');
    db.prepare('INSERT INTO "odd""table" VALUES (?)').run("safe");
    const snapshot = getDatabaseSnapshot(db, databaseQuerySchema.parse({ size: "1", order: "desc" }));
    assert.ok(snapshot.tables.every(table => table.rows.length <= 1));
    assert.equal(snapshot.tables.find(table => table.name === "customers")?.pagination.total, 3);
    assert.deepEqual(snapshot.tables.find(table => table.name === 'odd"table')?.rows, [{ 'odd"column': "safe" }]);
    assert.deepEqual(snapshot.tables.find(table => table.name === "orders")?.pagination,
      { page: 1, size: 1, total: 0, totalPages: 0 });
  } finally { db.close(); }
});

test("HTTP endpoints paginate and return 400 for invalid or malicious queries", async () => {
  const db = createDatabase(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP address");
    const base = `http://127.0.0.1:${address.port}/api`;
    const response = await fetch(`${base}/customers?page=2&size=1&sortBy=name&order=desc`);
    assert.equal(response.status, HTTP_STATUS.OK);
    assert.equal(customerPageSchema.parse(await response.json()).items[0]?.name, "Bob");
    const drivers = await fetch(`${base}/drivers?size=1`);
    assert.equal(drivers.status, HTTP_STATUS.OK);
    const snapshot = await fetch(`${base}/db?size=1`);
    assert.ok(databaseSnapshotSchema.parse(await snapshot.json()).tables.every(table => table.rows.length <= 1));
    for (const path of [
      "/customers?size=101", "/customers?size=1&size=2", "/drivers?size[value]=1",
      "/customers?sortBy=name%3BDROP%20TABLE%20customers", "/drivers?order=desc%3BDELETE",
      "/db?size=-1", "/db?sortBy=name",
    ]) assert.equal((await fetch(base + path)).status, HTTP_STATUS.BAD_REQUEST, path);
    assert.equal(customerPageSchema.parse(await (await fetch(`${base}/customers`)).json()).pagination.total, 3);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    db.close();
  }
});

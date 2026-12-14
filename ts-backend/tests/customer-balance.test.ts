import { HTTP_STATUS } from "../../shared/http-status.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../app.js";
import { createDatabase } from "../database.js";
import { customerSchema } from "../models/customer.js";

test("balance endpoint adds money precisely, validates input, and isolates customers", async () => {
  const db = createDatabase(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP address");
    const base = `http://127.0.0.1:${address.port}/api/customers`;
    async function add(id: string, body: unknown) {
      return fetch(`${base}/${id}/balance`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
    }
    const first = await add("1", { amount: 10 });
    assert.equal(first.status, HTTP_STATUS.OK);
    assert.equal(customerSchema.parse(await first.json()).balance, 110);
    await add("1", { amount: 0.29 });
    const decimal = await add("1", { amount: 0.01 });
    assert.equal(customerSchema.parse(await decimal.json()).balance, 110.30);
    assert.equal(customerSchema.parse(db.prepare("SELECT * FROM customers WHERE id = ?").get(2)).balance, 50);
    for (const body of [{}, { amount: 0 }, { amount: -10 }, { amount: "10" }, { amount: 0.001 }, { amount: 1, balance: 1000 }]) {
      assert.equal((await add("1", body)).status, HTTP_STATUS.BAD_REQUEST);
    }
    assert.equal((await add("999", { amount: 10 })).status, HTTP_STATUS.NOT_FOUND);
    assert.equal((await add("1%3BDROP%20TABLE%20customers", { amount: 10 })).status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(customerSchema.parse(db.prepare("SELECT * FROM customers WHERE id = ?").get(1)).balance, 110.30);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    db.close();
  }
});

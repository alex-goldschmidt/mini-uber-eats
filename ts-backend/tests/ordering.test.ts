import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../app.js";
import { createDatabase } from "../database.js";

test("ordering uses persisted fees, charges atomically, and rejects invalid carts", async () => {
  const db = createDatabase(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP address");
    const base = `http://127.0.0.1:${address.port}/api`;
    const restaurants = await (await fetch(`${base}/restaurants`)).json() as { id: number }[];
    const restaurantId = restaurants[0].id;
    const menu = await (await fetch(`${base}/restaurants/${restaurantId}/menu`)).json() as { id: number; price: number }[];
    db.prepare("INSERT INTO customer_restaurants (key, feePercentage) VALUES (?, ?)").run(`1:${restaurantId}`, 12.25);
    const fee = await (await fetch(`${base}/customers/1/restaurants/${restaurantId}/fee`)).json();
    assert.equal(fee.feePercentage, 12.25);
    const submit = (items: { menuItemId: number; quantity: number }[]) => fetch(`${base}/orders`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: 1, restaurantId, items }),
    });
    const response = await submit([{ menuItemId: menu[0].id, quantity: 2 }]);
    assert.equal(response.status, 201);
    const order = await response.json() as { id: number; total: number };
    const itemsCents = Math.round(menu[0].price * 100) * 2;
    assert.equal(order.total, (itemsCents + 500 + Math.round(itemsCents * 0.1225)) / 100);
    assert.deepEqual(db.prepare("SELECT balance FROM customers WHERE id = 1").get(), { balance: (10000 - Math.round(order.total * 100)) / 100 });
    assert.deepEqual(db.prepare("SELECT status FROM orders WHERE id = ?").get(order.id), { status: "placed" });
    assert.deepEqual(db.prepare("SELECT quantity FROM order_items WHERE orderId = ?").get(order.id), { quantity: 2 });
    const other = await (await fetch(`${base}/restaurants/${restaurants[1].id}/menu`)).json() as { id: number }[];
    for (const items of [
      [], [{ menuItemId: menu[0].id, quantity: 0 }],
      [{ menuItemId: menu[0].id, quantity: 100 }],
      [{ menuItemId: menu[0].id, quantity: 1 }, { menuItemId: other[0].id, quantity: 1 }],
      [{ menuItemId: menu[0].id, quantity: 1 }, { menuItemId: menu[0].id, quantity: 1 }],
    ]) assert.equal((await submit(items)).status, 400);
    assert.deepEqual(db.prepare("SELECT COUNT(*) AS count FROM orders").get(), { count: 1 });
    assert.deepEqual(db.prepare("SELECT balance FROM customers WHERE id = 1").get(), { balance: (10000 - Math.round(order.total * 100)) / 100 });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    db.close();
  }
});

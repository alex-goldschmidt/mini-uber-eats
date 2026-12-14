import { HTTP_STATUS } from "../../shared/http-status.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../app.js";
import { createDatabase } from "../database.js";
import { restaurantPageSchema, menuPageSchema } from "../models/restaurant.js";
import { createdOrderSchema } from "../models/order.js";
import { customerRestaurantSchema } from "../models/customer-restaurant.js";

test("ordering uses persisted fees, charges atomically, and rejects invalid carts", async () => {
  const db = createDatabase(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP address");
    const base = `http://127.0.0.1:${address.port}/api`;
    const restaurants = restaurantPageSchema.parse(await (await fetch(`${base}/restaurants`)).json()).items;
    const restaurantId = restaurants[0].id;
    const menu = menuPageSchema.parse(await (await fetch(`${base}/restaurants/${restaurantId}/menu`)).json()).items;
    db.prepare("INSERT INTO customer_restaurants (key, feePercentage) VALUES (?, ?)").run(`1:${restaurantId}`, 12.25);
    const fee = customerRestaurantSchema.parse(await (await fetch(`${base}/customers/1/restaurants/${restaurantId}/fee`)).json());
    assert.equal(fee.feePercentage, 12.25);
    const submit = (items: { menuItemId: number; quantity: number }[]) => fetch(`${base}/orders`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: 1, restaurantId, items }),
    });
    const response = await submit([{ menuItemId: menu[0].id, quantity: 2 }]);
    assert.equal(response.status, HTTP_STATUS.CREATED);
    const order = createdOrderSchema.parse(await response.json());
    const itemsCents = Math.round(menu[0].price * 100) * 2;
    assert.equal(order.total, (itemsCents + 500 + Math.round(itemsCents * 0.1225)) / 100);
    assert.deepEqual(db.prepare("SELECT balance FROM customers WHERE id = 1").get(), { balance: (10000 - Math.round(order.total * 100)) / 100 });
    assert.deepEqual(db.prepare("SELECT status FROM orders WHERE id = ?").get(order.id), { status: "placed" });
    assert.deepEqual(db.prepare("SELECT quantity FROM order_items WHERE orderId = ?").get(order.id), { quantity: 2 });
    const other = menuPageSchema.parse(await (await fetch(`${base}/restaurants/${restaurants[1].id}/menu`)).json()).items;
    for (const items of [
      [], [{ menuItemId: menu[0].id, quantity: 0 }],
      [{ menuItemId: menu[0].id, quantity: 100 }],
      [{ menuItemId: menu[0].id, quantity: 1 }, { menuItemId: other[0].id, quantity: 1 }],
      [{ menuItemId: menu[0].id, quantity: 1 }, { menuItemId: menu[0].id, quantity: 1 }],
    ]) assert.equal((await submit(items)).status, HTTP_STATUS.BAD_REQUEST);
    assert.deepEqual(db.prepare("SELECT COUNT(*) AS count FROM orders").get(), { count: 1 });
    assert.deepEqual(db.prepare("SELECT balance FROM customers WHERE id = 1").get(), { balance: (10000 - Math.round(order.total * 100)) / 100 });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    db.close();
  }
});

test("ordering validation rejects malformed requests and missing entities without writing", async () => {
  const db = createDatabase(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP address");
    const base = `http://127.0.0.1:${address.port}/api`;
    for (const path of ["/restaurants/1e0/menu", "/restaurants/1.0/menu", "/customers/0/restaurants/1/fee"]) {
      assert.equal((await fetch(base + path)).status, HTTP_STATUS.BAD_REQUEST);
    }
    for (const path of ["/restaurants/999/menu", "/customers/999/restaurants/1/fee", "/customers/1/restaurants/999/fee"]) {
      assert.equal((await fetch(base + path)).status, HTTP_STATUS.NOT_FOUND);
    }
    const body = { customerId: 1, restaurantId: 1, items: [{ menuItemId: 1, quantity: 1 }] };
    for (const { request, status } of [
      { request: { ...body, total: 0.01 }, status: HTTP_STATUS.BAD_REQUEST },
      { request: { ...body, customerId: "1" }, status: HTTP_STATUS.BAD_REQUEST },
      { request: { ...body, customerId: 999 }, status: HTTP_STATUS.NOT_FOUND },
      { request: { ...body, restaurantId: 999 }, status: HTTP_STATUS.NOT_FOUND },
    ]) {
      // Cases retain unknown input shapes; the HTTP boundary must validate them.
      const response = await fetch(`${base}/orders`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request),
      });
      assert.equal(response.status, status);
    }
    assert.equal((await fetch(`${base}/orders`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
    })).status, HTTP_STATUS.BAD_REQUEST);
    assert.deepEqual(db.prepare("SELECT COUNT(*) AS count FROM orders").get(), { count: 0 });
    assert.deepEqual(db.prepare("SELECT balance FROM customers WHERE id = ?").get(1), { balance: 100 });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    db.close();
  }
});

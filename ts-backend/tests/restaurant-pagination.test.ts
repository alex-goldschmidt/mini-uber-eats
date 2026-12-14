import { HTTP_STATUS } from "../../shared/http-status.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../app.js";
import { createDatabase } from "../database.js";
import { menuPageSchema, restaurantPageSchema } from "../models/restaurant.js";

test("restaurant and menu lists paginate, sort, scope totals and reject injection", async () => {
  const db = createDatabase(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP address");
    const base = `http://127.0.0.1:${address.port}/api`;
    const restaurants = restaurantPageSchema.parse(await (await fetch(`${base}/restaurants?page=2&size=1&sortBy=name&order=desc`)).json());
    assert.equal(restaurants.items[0]?.name, "Fresh Bowls");
    assert.deepEqual(restaurants.pagination, { page: 2, size: 1, total: 2, totalPages: 2 });
    const menu = menuPageSchema.parse(await (await fetch(`${base}/restaurants/1/menu?page=2&size=1&sortBy=price&order=desc`)).json());
    assert.equal(menu.items[0]?.name, "Garlic bread");
    assert.deepEqual(menu.pagination, { page: 2, size: 1, total: 2, totalPages: 2 });
    assert.deepEqual(restaurantPageSchema.parse(await (await fetch(`${base}/restaurants?page=99`)).json()).items, []);
    for (const path of [
      "/restaurants?size=101", "/restaurants?page=0", "/restaurants?sortBy=balance",
      "/restaurants?size=1&size=2", "/restaurants?sortBy=name%3BDROP%20TABLE%20restaurants",
      "/restaurants/1/menu?sortBy=price%3BDROP%20TABLE%20menu_items",
      "/restaurants/1/menu?order=asc%3BDELETE", "/restaurants/1/menu?size[value]=1",
      "/restaurants/1/menu?unexpected=true",
    ]) assert.equal((await fetch(base + path)).status, HTTP_STATUS.BAD_REQUEST, path);
    assert.equal((await fetch(`${base}/restaurants/999/menu`)).status, HTTP_STATUS.NOT_FOUND);
    // Equal sort values still use ID to separate pages deterministically.
    db.prepare("UPDATE restaurants SET name = ?").run("Same name");
    const ids = [];
    for (const page of [1, 2]) {
      const result = restaurantPageSchema.parse(await (await fetch(`${base}/restaurants?page=${page}&size=1&sortBy=name`)).json());
      ids.push(...result.items.map(item => item.id));
    }
    assert.deepEqual(ids, [1, 2]);
    db.prepare("DELETE FROM menu_items WHERE restaurantId = ?").run(1);
    const empty = menuPageSchema.parse(await (await fetch(`${base}/restaurants/1/menu`)).json());
    assert.deepEqual(empty.items, []);
    assert.equal(empty.pagination.totalPages, 0);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    db.close();
  }
});

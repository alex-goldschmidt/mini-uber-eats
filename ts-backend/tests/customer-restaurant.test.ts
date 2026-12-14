import assert from "node:assert/strict";
import { test } from "node:test";
import { createDatabase } from "../database.js";
import { getOrCreateCustomerRestaurantFee } from "../services/customer-restaurant.service.js";

test("pair fees are decimal, stable, unique and within the README range", (t) => {
  const random = t.mock.method(Math, "random", () => 0.375);
  const db = createDatabase(":memory:");
  try {
    const fee = getOrCreateCustomerRestaurantFee(db, 1, 23);
    assert.equal(fee.key, "1:23");
    assert.equal(fee.feePercentage, 12.25);
    assert.ok(fee.feePercentage >= 10 && fee.feePercentage <= 16);
    random.mock.mockImplementation(() => 0.75);
    assert.deepEqual(getOrCreateCustomerRestaurantFee(db, 1, 23), fee);
    assert.equal(getOrCreateCustomerRestaurantFee(db, 12, 3).key, "12:3");
    assert.throws(() => db.prepare(
      "INSERT INTO customer_restaurants (key, feePercentage) VALUES (?, ?)",
    ).run("1:23", 12));
  } finally { db.close(); }
});

test("decimal percentages persist, invalid percentages and pair IDs are rejected", () => {
  const db = createDatabase(":memory:");
  try {
    const insert = db.prepare("INSERT INTO customer_restaurants (key, feePercentage) VALUES (?, ?)");
    insert.run("1:2", 12.5);
    assert.equal(getOrCreateCustomerRestaurantFee(db, 1, 2).feePercentage, 12.5);
    for (const rate of [9.9, 16.1]) assert.throws(() => insert.run("2:3", rate));
    for (const id of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.throws(() => getOrCreateCustomerRestaurantFee(db, id, 1));
    }
  } finally { db.close(); }
});

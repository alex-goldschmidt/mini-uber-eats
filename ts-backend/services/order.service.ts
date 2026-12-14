import type Database from "better-sqlite3";
import { InvalidInputError, NotFoundError } from "../errors.js";
import { customerSchema } from "../models/customer.js";
import { createdOrderSchema, type CreatedOrder, type PlaceOrder } from "../models/order.js";
import { menuItemSchema } from "../models/restaurant.js";
import { getOrCreateCustomerRestaurantFee } from "./customer-restaurant.service.js";
import { requireRestaurant } from "./restaurant.service.js";

export function placeOrder(db: Database.Database, input: PlaceOrder): CreatedOrder {
  const { customerId, restaurantId, items } = input;
  return db.transaction(() => {
    const row = db.prepare("SELECT id, name, balance FROM customers WHERE id = ?").get(customerId);
    if (row === undefined) throw new NotFoundError("Customer not found");
    const customer = customerSchema.parse(row);
    requireRestaurant(db, restaurantId);
    const entries = items.map(item => {
      const menu = db.prepare(
        "SELECT id, name, price FROM menu_items WHERE id = ? AND restaurantId = ?",
      ).get(item.menuItemId, restaurantId);
      if (menu === undefined) throw new InvalidInputError("Menu item does not belong to this restaurant");
      return { ...menuItemSchema.parse(menu), quantity: item.quantity };
    });
    const itemsCents = entries.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
    const { feePercentage } = getOrCreateCustomerRestaurantFee(db, customerId, restaurantId);
    const deliveryCents = 500 + Math.round(itemsCents * feePercentage / 100);
    const totalCents = itemsCents + deliveryCents;
    const balanceCents = Math.round(customer.balance * 100);
    if (![itemsCents, deliveryCents, totalCents, balanceCents].every(Number.isSafeInteger)) {
      throw new InvalidInputError("Monetary value is too large");
    }
    if (balanceCents < totalCents) throw new InvalidInputError("Insufficient balance");

    const result = db.prepare(`
      INSERT INTO orders (customerId, restaurantId, itemsCost, deliveryFee, total) VALUES (?, ?, ?, ?, ?)
    `).run(customerId, restaurantId, itemsCents / 100, deliveryCents / 100, totalCents / 100);
    const insert = db.prepare(
      "INSERT INTO order_items (orderId, menuItemId, name, price, quantity) VALUES (?, ?, ?, ?, ?)",
    );
    for (const item of entries) {
      insert.run(result.lastInsertRowid, item.id, item.name, item.price, item.quantity);
    }
    db.prepare("UPDATE customers SET balance = ? WHERE id = ?").run((balanceCents - totalCents) / 100, customerId);
    return createdOrderSchema.parse({ id: Number(result.lastInsertRowid), total: totalCents / 100 });
  })();
}

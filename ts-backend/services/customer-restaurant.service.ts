import { NotFoundError } from "../errors.js";
import { requireRestaurant } from "./restaurant.service.js";
import type Database from "better-sqlite3";
import {
  customerRestaurantPairSchema,
  customerRestaurantSchema,
  type CustomerRestaurant,
} from "../models/customer-restaurant.js";

export function getOrCreateCustomerRestaurantFee(
  db: Database.Database,
  customerId: number,
  restaurantId: number,
): CustomerRestaurant {
  const pair = customerRestaurantPairSchema.parse({ customerId, restaurantId });
  const key = `${pair.customerId}:${pair.restaurantId}`;

  return db.transaction(() => {
    db.prepare(`
      INSERT INTO customer_restaurants (key, feePercentage) VALUES (?, ?)
      ON CONFLICT(key) DO NOTHING
    `).run(key, 10 + Math.random() * 6);

    return customerRestaurantSchema.parse(db.prepare(
      "SELECT key, feePercentage FROM customer_restaurants WHERE key = ?",
    ).get(key));
  })();
}

export function getCustomerRestaurantFee(db: Database.Database, customerId: number, restaurantId: number): CustomerRestaurant {
  if (db.prepare("SELECT id FROM customers WHERE id = ?").get(customerId) === undefined) {
    throw new NotFoundError("Customer not found");
  }
  requireRestaurant(db, restaurantId);
  return getOrCreateCustomerRestaurantFee(db, customerId, restaurantId);
}

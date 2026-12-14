import type Database from "better-sqlite3";
import { NotFoundError } from "../errors.js";
import { restaurantSchema, restaurantListSchema, menuListSchema, type Restaurant, type MenuItem } from "../models/restaurant.js";

export function requireRestaurant(db: Database.Database, id: number): Restaurant {
  const row = db.prepare("SELECT id, name FROM restaurants WHERE id = ?").get(id);
  if (row === undefined) throw new NotFoundError("Restaurant not found");
  return restaurantSchema.parse(row);
}

export function listRestaurants(db: Database.Database): Restaurant[] {
  return restaurantListSchema.parse(db.prepare("SELECT id, name FROM restaurants ORDER BY name, id").all());
}

export function listRestaurantMenu(db: Database.Database, restaurantId: number): MenuItem[] {
  requireRestaurant(db, restaurantId);
  return menuListSchema.parse(db.prepare(
    "SELECT id, name, price FROM menu_items WHERE restaurantId = ? ORDER BY id",
  ).all(restaurantId));
}

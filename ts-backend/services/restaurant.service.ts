import type Database from "better-sqlite3";
import { NotFoundError } from "../errors.js";
import { countRowSchema } from "../entities/metadata.js";
import { restaurantSchema, restaurantPageSchema, menuPageSchema,
  type Restaurant, type RestaurantPage, type MenuPage, type RestaurantListQuery, type MenuListQuery,
} from "../models/restaurant.js";
import { offset, pagination, sortDirection } from "./pagination.js";

const restaurantColumns = { id: '"id"', name: '"name"' };
const menuColumns = { id: '"id"', name: '"name"', price: '"price"' };

export function requireRestaurant(db: Database.Database, id: number): Restaurant {
  const row = db.prepare("SELECT id, name FROM restaurants WHERE id = ?").get(id);
  if (row === undefined) throw new NotFoundError("Restaurant not found");
  return restaurantSchema.parse(row);
}

export function listRestaurants(db: Database.Database, query: RestaurantListQuery): RestaurantPage {
  return db.transaction(() => {
    const direction = sortDirection(query);
    const rows = db.prepare(`
      SELECT id, name FROM restaurants
      ORDER BY ${restaurantColumns[query.sortBy]} ${direction}, id ${direction} LIMIT ? OFFSET ?
    `).all(query.size, offset(query));
    const { count } = countRowSchema.parse(db.prepare("SELECT COUNT(*) AS count FROM restaurants").get());
    return restaurantPageSchema.parse({ items: rows, pagination: pagination(query, count) });
  })();
}

export function listRestaurantMenu(db: Database.Database, restaurantId: number, query: MenuListQuery): MenuPage {
  return db.transaction(() => {
    requireRestaurant(db, restaurantId);
    const direction = sortDirection(query);
    const rows = db.prepare(`
      SELECT id, name, price FROM menu_items WHERE restaurantId = ?
      ORDER BY ${menuColumns[query.sortBy]} ${direction}, id ${direction} LIMIT ? OFFSET ?
    `).all(restaurantId, query.size, offset(query));
    const { count } = countRowSchema.parse(db.prepare(
      "SELECT COUNT(*) AS count FROM menu_items WHERE restaurantId = ?",
    ).get(restaurantId));
    return menuPageSchema.parse({ items: rows, pagination: pagination(query, count) });
  })();
}

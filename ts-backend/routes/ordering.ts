import { Router } from "express";
import type Database from "better-sqlite3";
import { createRestaurantController } from "../controllers/restaurant.controller.js";
import { createCustomerRestaurantController } from "../controllers/customer-restaurant.controller.js";
import { createOrderController } from "../controllers/order.controller.js";

export function createOrderingRoutes(db: Database.Database) {
  const router = Router();
  const restaurants = createRestaurantController(db);
  const customerRestaurants = createCustomerRestaurantController(db);
  const orders = createOrderController(db);
  router.get("/restaurants", restaurants.list);
  router.get("/restaurants/:restaurantId/menu", restaurants.menu);
  router.get("/customers/:customerId/restaurants/:restaurantId/fee", customerRestaurants.fee);
  router.post("/orders", orders.place);
  return router;
}

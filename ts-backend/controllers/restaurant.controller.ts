import type Database from "better-sqlite3";
import { listRestaurants, listRestaurantMenu } from "../services/restaurant.service.js";
import { validateRestaurantParams } from "../validation/ordering.js";
import { wrapController } from "./wrap-controller.js";

export function createRestaurantController(db: Database.Database) {
  return {
    list: wrapController((_req, res) => {
      res.json(listRestaurants(db));
    }),
    menu: wrapController((req, res) => {
      const { restaurantId } = validateRestaurantParams(req.params);
      res.json(listRestaurantMenu(db, restaurantId));
    }),
  };
}

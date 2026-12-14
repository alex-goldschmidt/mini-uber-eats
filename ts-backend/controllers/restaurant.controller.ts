import type Database from "better-sqlite3";
import { listRestaurants, listRestaurantMenu } from "../services/restaurant.service.js";
import { validateMenuRequest, validateRestaurantListQuery } from "../validation/ordering.js";
import { wrapController } from "./wrap-controller.js";

export function createRestaurantController(db: Database.Database) {
  return {
    list: wrapController((req, res) => {
      const query = validateRestaurantListQuery(req.query);
      res.json(listRestaurants(db, query));
    }),
    menu: wrapController((req, res) => {
      const { restaurantId, query } = validateMenuRequest(req.params, req.query);
      res.json(listRestaurantMenu(db, restaurantId, query));
    }),
  };
}

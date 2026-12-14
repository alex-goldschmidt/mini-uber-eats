import type Database from "better-sqlite3";
import { getCustomerRestaurantFee } from "../services/customer-restaurant.service.js";
import { validateFeeParams } from "../validation/ordering.js";
import { wrapController } from "./wrap-controller.js";

export function createCustomerRestaurantController(db: Database.Database) {
  return {
    fee: wrapController((req, res) => {
      const { customerId, restaurantId } = validateFeeParams(req.params);
      res.json(getCustomerRestaurantFee(db, customerId, restaurantId));
    }),
  };
}

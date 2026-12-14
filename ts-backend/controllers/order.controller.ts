import type Database from "better-sqlite3";
import { placeOrder } from "../services/order.service.js";
import { validatePlaceOrder } from "../validation/ordering.js";
import { wrapController } from "./wrap-controller.js";

export function createOrderController(db: Database.Database) {
  return {
    place: wrapController((req, res) => {
      const input = validatePlaceOrder(req.body);
      res.status(201).json(placeOrder(db, input));
    }),
  };
}

import type Database from "better-sqlite3";
import { addCustomerBalance, listCustomers } from "../services/customer.service.js";
import { validateAddCustomerBalance } from "../validation/customer.js";
import { validateListQuery } from "../validation/query.js";
import { wrapController } from "./wrap-controller.js";

export function createCustomerController(db: Database.Database) {
  return {
    list: wrapController((req, res) => {
      const query = validateListQuery(req.query);
      res.json(listCustomers(db, query));
    }),
    addBalance: wrapController((req, res) => {
      const { id, amount } = validateAddCustomerBalance(req.params, req.body);
      res.json(addCustomerBalance(db, id, amount));
    }),
  };
}

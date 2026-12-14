import type Database from "better-sqlite3";
import { addCustomerBalance, listCustomers } from "../services/customer.service.js";
import { addBalanceSchema, customerIdSchema } from "../models/customer.js";
import { InvalidInputError } from "../errors.js";
import { listQuerySchema } from "../models/pagination.js";
import { parseQuery } from "../middleware/parse-query.js";
import { wrapController } from "./wrap-controller.js";

export function createCustomerController(db: Database.Database) {
  return {
    list: wrapController((req, res) => {
      const query = parseQuery(listQuerySchema, req.query);
      res.json(listCustomers(db, query));
    }),
    addBalance: wrapController((req, res) => {
      const id = customerIdSchema.safeParse(req.params.id);
      const input = addBalanceSchema.safeParse(req.body);
      if (!id.success || !input.success) {
        throw new InvalidInputError("Provide a valid customer ID and a positive amount with at most two decimal places");
      }
      res.json(addCustomerBalance(db, id.data, input.data.amount));
    }),
  };
}

import type Database from "better-sqlite3";
import { countRowSchema } from "../entities/metadata.js";
import { addBalanceSchema, customerSchema, customerPageSchema, type Customer, type CustomerPage } from "../models/customer.js";
import { InvalidInputError, NotFoundError } from "../errors.js";
import type { ListQuery } from "../models/pagination.js";
import { listOrderBy, offset, pagination } from "./pagination.js";

export function listCustomers(db: Database.Database, query: ListQuery): CustomerPage {
  return db.transaction(() => {
    const rows = db.prepare(`SELECT id, name, balance FROM customers ORDER BY ${listOrderBy(query)} LIMIT ? OFFSET ?`)
      .all(query.size, offset(query));
    const { count } = countRowSchema.parse(db.prepare("SELECT COUNT(*) AS count FROM customers").get());
    return customerPageSchema.parse({ items: rows, pagination: pagination(query, count) });
  })();
}

export function addCustomerBalance(db: Database.Database, customerId: number, amount: number): Customer {
  const input = addBalanceSchema.safeParse({ amount });
  if (!input.success) throw new InvalidInputError("Amount must be a positive monetary value with at most two decimal places");

  return db.transaction(() => {
    const row = db.prepare("SELECT id, name, balance FROM customers WHERE id = ?").get(customerId);
    if (row === undefined) throw new NotFoundError("Customer not found");
    const customer = customerSchema.parse(row);
    const totalCents = Math.round(customer.balance * 100) + Math.round(input.data.amount * 100);
    if (!Number.isSafeInteger(totalCents)) throw new InvalidInputError("Resulting balance is too large");

    return customerSchema.parse(db.prepare(`
      UPDATE customers SET balance = ? WHERE id = ? RETURNING id, name, balance
    `).get(totalCents / 100, customerId));
  })();
}

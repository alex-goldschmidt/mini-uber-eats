import { z } from "zod";
import { addBalanceSchema, customerIdSchema } from "../models/customer.js";
import { parseInput } from "./parse.js";

const customerParamsSchema = z.object({ id: customerIdSchema }).strict();

export function validateAddCustomerBalance(params: unknown, body: unknown) {
  return {
    ...parseInput(customerParamsSchema, params, "Invalid customer ID"),
    ...parseInput(addBalanceSchema, body, "Provide a positive amount with at most two decimal places"),
  };
}

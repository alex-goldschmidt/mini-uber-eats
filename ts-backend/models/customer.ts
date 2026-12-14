import { z } from "zod";
import { paginationSchema } from "./pagination.js";

export const customerSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  balance: z.number(),
});

export type Customer = z.infer<typeof customerSchema>;

export const customerPageSchema = z.object({
  items: z.array(customerSchema),
  pagination: paginationSchema,
});
export type CustomerPage = z.infer<typeof customerPageSchema>;

export const customerIdSchema = z.string().regex(/^[1-9]\d*$/)
  .transform(Number).pipe(z.number().int().safe().positive());

export const addBalanceSchema = z.object({
  amount: z.number().positive().multipleOf(0.01).max(Number.MAX_SAFE_INTEGER / 100),
}).strict();

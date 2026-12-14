import { z } from "zod";
import { paginationSchema } from "./pagination.js";

export const driverSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  balance: z.number(),
});

export type Driver = z.infer<typeof driverSchema>;

export const driverPageSchema = z.object({
  items: z.array(driverSchema),
  pagination: paginationSchema,
});
export type DriverPage = z.infer<typeof driverPageSchema>;

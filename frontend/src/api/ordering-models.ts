import { z } from "zod";
import { paginationSchema } from "./models";

export const restaurantSchema = z.object({ id: z.number().int().safe().positive(), name: z.string() });
export type Restaurant = z.infer<typeof restaurantSchema>;
export const restaurantPageSchema = z.object({ items: z.array(restaurantSchema), pagination: paginationSchema });
export const menuPageSchema = z.object({
  items: z.array(z.object({ id: z.number().int().safe().positive(), name: z.string(), price: z.number().nonnegative() })),
  pagination: paginationSchema,
});
export const feeSchema = z.object({ feePercentage: z.number().min(10).max(16) });
export const createdOrderSchema = z.object({ id: z.number().int().safe().positive(), total: z.number().nonnegative() });

export interface RestaurantListParameters {
  page: number;
  size: number;
  sortBy: "id" | "name";
  order: "asc" | "desc";
}
export interface MenuListParameters {
  page: number;
  size: number;
  sortBy: "id" | "name" | "price";
  order: "asc" | "desc";
}
export interface PlaceOrderInput {
  customerId: number;
  restaurantId: number;
  items: { menuItemId: number; quantity: number }[];
}

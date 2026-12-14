import { z } from "zod";
import { paginationSchema, paginationQuerySchema } from "./pagination.js";

export const restaurantSchema = z.object({
  id: z.number().int().safe().positive(),
  name: z.string(),
});
export const restaurantListSchema = z.array(restaurantSchema);
export type Restaurant = z.infer<typeof restaurantSchema>;

export const menuItemSchema = z.object({
  id: z.number().int().safe().positive(),
  name: z.string(),
  price: z.number().nonnegative(),
});
export const menuListSchema = z.array(menuItemSchema);
export type MenuItem = z.infer<typeof menuItemSchema>;

export const restaurantPageSchema = z.object({ items: restaurantListSchema, pagination: paginationSchema });
export type RestaurantPage = z.infer<typeof restaurantPageSchema>;
export const menuPageSchema = z.object({ items: menuListSchema, pagination: paginationSchema });
export type MenuPage = z.infer<typeof menuPageSchema>;

export const restaurantListQuerySchema = paginationQuerySchema.safeExtend({
  sortBy: z.enum(["id", "name"]).default("name"),
}).strict();
export type RestaurantListQuery = z.infer<typeof restaurantListQuerySchema>;

export const menuListQuerySchema = paginationQuerySchema.safeExtend({
  sortBy: z.enum(["id", "name", "price"]).default("id"),
}).strict();
export type MenuListQuery = z.infer<typeof menuListQuerySchema>;

import { z } from "zod";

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

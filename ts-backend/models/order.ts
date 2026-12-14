import { z } from "zod";

export const placeOrderSchema = z.object({
  customerId: z.number().int().safe().positive(),
  restaurantId: z.number().int().safe().positive(),
  items: z.array(z.object({
    menuItemId: z.number().int().safe().positive(),
    quantity: z.number().int().min(1).max(100),
  }).strict()).min(1).max(100),
}).strict().refine(
  ({ items }) => new Set(items.map(item => item.menuItemId)).size === items.length,
  { message: "Duplicate menu items", path: ["items"] },
);
export type PlaceOrder = z.infer<typeof placeOrderSchema>;

export const createdOrderSchema = z.object({
  id: z.number().int().safe().positive(),
  total: z.number().nonnegative(),
});
export type CreatedOrder = z.infer<typeof createdOrderSchema>;

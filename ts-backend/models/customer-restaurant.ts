import { z } from "zod";

export const customerRestaurantPairSchema = z.object({
  customerId: z.number().int().safe().positive(),
  restaurantId: z.number().int().safe().positive(),
});

export const customerRestaurantSchema = z.object({
  key: z.string(),
  feePercentage: z.number().min(10).max(16),
});

export type CustomerRestaurant = z.infer<typeof customerRestaurantSchema>;

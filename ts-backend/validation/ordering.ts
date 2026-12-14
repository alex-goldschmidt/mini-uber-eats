import { z } from "zod";
import { customerIdSchema } from "../models/customer.js";
import { placeOrderSchema } from "../models/order.js";
import { restaurantListQuerySchema, menuListQuerySchema } from "../models/restaurant.js";
import { parseQuery } from "./query.js";
import { parseInput } from "./parse.js";

const restaurantParamsSchema = z.object({ restaurantId: customerIdSchema }).strict();
const feeParamsSchema = restaurantParamsSchema.extend({ customerId: customerIdSchema });

export function validateRestaurantParams(params: unknown) {
  return parseInput(restaurantParamsSchema, params, "Invalid restaurant ID");
}

export function validateFeeParams(params: unknown) {
  return parseInput(feeParamsSchema, params, "Invalid customer or restaurant ID");
}

export function validatePlaceOrder(body: unknown) {
  return parseInput(placeOrderSchema, body, "Invalid order");
}

export function validateRestaurantListQuery(query: unknown) {
  return parseQuery(restaurantListQuerySchema, query);
}

export function validateMenuRequest(params: unknown, query: unknown) {
  return { ...validateRestaurantParams(params), query: parseQuery(menuListQuerySchema, query) };
}

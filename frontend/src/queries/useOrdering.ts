import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "../api/client";

const restaurantsSchema = z.array(z.object({ id: z.number().int().positive(), name: z.string() }));
const menuSchema = z.array(z.object({ id: z.number().int().positive(), name: z.string(), price: z.number().nonnegative() }));
const feeSchema = z.object({ feePercentage: z.number().min(10).max(16) });
const orderSchema = z.object({ id: z.number().int().positive(), total: z.number().nonnegative() });

export function useRestaurants() {
  return useQuery({ queryKey: ["restaurants"], queryFn: ({ signal }) => apiRequest("/restaurants", restaurantsSchema, { signal }) });
}

export function useMenu(restaurantId: number | null) {
  return useQuery({ queryKey: ["menu", restaurantId], enabled: restaurantId !== null,
    queryFn: ({ signal }) => apiRequest(`/restaurants/${restaurantId}/menu`, menuSchema, { signal }) });
}

export function useDeliveryFee(customerId: number, restaurantId: number | null) {
  return useQuery({ queryKey: ["deliveryFee", customerId, restaurantId], enabled: restaurantId !== null,
    queryFn: ({ signal }) => apiRequest(`/customers/${customerId}/restaurants/${restaurantId}/fee`, feeSchema, { signal }) });
}

export function usePlaceOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { customerId: number; restaurantId: number; items: { menuItemId: number; quantity: number }[] }) =>
      apiRequest("/orders", orderSchema, { method: "POST", body }),
    onSuccess: async () => {
      await Promise.all(["customers", "orders", "database"].map(key => client.invalidateQueries({ queryKey: [key] })));
    },
  });
}

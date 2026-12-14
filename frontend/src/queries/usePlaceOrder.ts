import { mutationOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { createdOrderSchema, type PlaceOrderInput } from "../api/ordering-models";

export function placeOrderMutationOptions() {
  return mutationOptions({
    mutationKey: ["orders", "place"],
    mutationFn: (body: PlaceOrderInput) => apiRequest("/orders", createdOrderSchema, { method: "POST", body }),
    retry: false,
  });
}

export function usePlaceOrder() {
  const client = useQueryClient();
  return useMutation({
    ...placeOrderMutationOptions(),
    onSuccess: async () => {
      await Promise.all(["customers", "orders", "database"].map(key => client.invalidateQueries({ queryKey: [key] })));
    },
  });
}

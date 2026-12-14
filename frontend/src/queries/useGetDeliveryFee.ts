import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { feeSchema } from "../api/ordering-models";

export function deliveryFeeQueryOptions(customerId: number, restaurantId: number | null) {
  return queryOptions({
    queryKey: ["deliveryFee", customerId, restaurantId],
    enabled: restaurantId !== null,
    queryFn: ({ signal }) => {
      if (restaurantId === null) throw new Error("Select a restaurant");
      return apiRequest(`/customers/${customerId}/restaurants/${restaurantId}/fee`, feeSchema, { signal });
    },
  });
}

export function useGetDeliveryFee(customerId: number, restaurantId: number | null) {
  return useQuery(deliveryFeeQueryOptions(customerId, restaurantId));
}

import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { menuPageSchema, type MenuListParameters } from "../api/ordering-models";
import { listSearch } from "./parameters";

export function restaurantMenuQueryOptions(restaurantId: number | null, parameters: MenuListParameters) {
  return queryOptions({
    queryKey: ["menu", restaurantId, parameters],
    enabled: restaurantId !== null,
    queryFn: ({ signal }) => {
      if (restaurantId === null) throw new Error("Select a restaurant");
      return apiRequest(`/restaurants/${restaurantId}/menu?${listSearch(parameters)}`, menuPageSchema, { signal });
    },
    // A different restaurant must never display the previous restaurant's menu.
    placeholderData: (previous, previousQuery) => previousQuery?.queryKey[1] === restaurantId ? previous : undefined,
  });
}

export function useGetRestaurantMenu(restaurantId: number | null, parameters: MenuListParameters) {
  return useQuery(restaurantMenuQueryOptions(restaurantId, parameters));
}

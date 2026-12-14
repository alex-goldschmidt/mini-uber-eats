import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { restaurantPageSchema, type RestaurantListParameters } from "../api/ordering-models";
import { listSearch } from "./parameters";

export function restaurantListQueryOptions(parameters: RestaurantListParameters) {
  return queryOptions({
    queryKey: ["restaurants", parameters],
    queryFn: ({ signal }) => apiRequest(`/restaurants?${listSearch(parameters)}`, restaurantPageSchema, { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useGetRestaurantList(parameters: RestaurantListParameters) {
  return useQuery(restaurantListQueryOptions(parameters));
}

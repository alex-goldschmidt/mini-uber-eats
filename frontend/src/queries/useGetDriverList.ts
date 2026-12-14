import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { peoplePageSchema, type ListParameters } from "../api/models";
import { listSearch } from "./parameters";

export function driversQueryOptions(parameters: ListParameters) {
  return queryOptions({
    queryKey: ["drivers", parameters],
    queryFn: ({ signal }) => apiRequest(`/drivers?${listSearch(parameters)}`, peoplePageSchema, { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useGetDriverList(parameters: ListParameters) {
  return useQuery(driversQueryOptions(parameters));
}

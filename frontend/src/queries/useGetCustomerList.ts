import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { peoplePageSchema, type ListParameters } from "../api/models";
import { listSearch } from "./parameters";

export function customersQueryOptions(parameters: ListParameters) {
  return queryOptions({
    queryKey: ["customers", parameters],
    queryFn: ({ signal }) => apiRequest(`/customers?${listSearch(parameters)}`, peoplePageSchema, { signal }),
    placeholderData: keepPreviousData,
  });
}

export function useGetCustomerList(parameters: ListParameters) {
  return useQuery(customersQueryOptions(parameters));
}

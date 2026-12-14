import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { databaseSnapshotSchema, type DatabaseParameters } from "../api/models";

export function databaseQueryOptions(parameters: DatabaseParameters) {
  const search = new URLSearchParams({
    page: String(parameters.page), size: String(parameters.size), order: parameters.order,
  });
  return queryOptions({
    queryKey: ["database", parameters],
    queryFn: ({ signal }) => apiRequest(`/db?${search}`, databaseSnapshotSchema, { signal }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useGetDatabase(parameters: DatabaseParameters, enabled: boolean) {
  return useQuery({ ...databaseQueryOptions(parameters), enabled });
}

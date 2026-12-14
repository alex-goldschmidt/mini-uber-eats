import type { ListParameters } from "../api/models";

export function listSearch(parameters: ListParameters): string {
  return new URLSearchParams({
    page: String(parameters.page), size: String(parameters.size),
    sortBy: parameters.sortBy, order: parameters.order,
  }).toString();
}

interface ListSearchParameters {
  page: number;
  size: number;
  sortBy: string;
  order: "asc" | "desc";
}

export function listSearch(parameters: ListSearchParameters): string {
  return new URLSearchParams({
    page: String(parameters.page), size: String(parameters.size),
    sortBy: parameters.sortBy, order: parameters.order,
  }).toString();
}

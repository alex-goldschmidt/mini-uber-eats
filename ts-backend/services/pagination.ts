import type { Pagination, PaginationQuery, ListQuery } from "../models/pagination.js";

// Identifiers and keywords cannot be bound as SQL values. Only these fixed
// fragments may be interpolated; user input is never interpolated directly.
const sortColumns = { id: '"id"', name: '"name"', balance: '"balance"' };
const sortDirections = { asc: "ASC", desc: "DESC" };

export function sortDirection(query: PaginationQuery): string {
  return sortDirections[query.order];
}

export function listOrderBy(query: ListQuery): string {
  const direction = sortDirection(query);
  return `${sortColumns[query.sortBy]} ${direction}, "id" ${direction}`;
}

export function offset(query: PaginationQuery): number {
  return (query.page - 1) * query.size;
}

export function pagination(query: PaginationQuery, total: number): Pagination {
  return { page: query.page, size: query.size, total, totalPages: Math.ceil(total / query.size) };
}

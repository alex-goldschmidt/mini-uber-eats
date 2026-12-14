import { z } from "zod";

export const paginationSchema = z.object({
  page: z.number().int().positive(),
  size: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export const personSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  balance: z.number(),
});

export const peoplePageSchema = z.object({
  items: z.array(personSchema),
  pagination: paginationSchema,
});

export const databaseSnapshotSchema = z.object({
  tables: z.array(z.object({
    name: z.string(),
    columns: z.array(z.string()),
    rows: z.array(z.record(z.string(), z.unknown())),
    pagination: paginationSchema,
  })),
});

export interface ListParameters {
  page: number;
  size: number;
  sortBy: "id" | "name" | "balance";
  order: "asc" | "desc";
}

export interface DatabaseParameters {
  page: number;
  size: number;
  order: "asc" | "desc";
}

import { z } from "zod";
import { databaseQuerySchema, listQuerySchema } from "../models/pagination.js";
import { parseInput } from "./parse.js";

export function parseQuery<T extends z.ZodType>(schema: T, query: unknown): z.output<T> {
  return parseInput(schema, query, "Invalid query parameters");
}

export function validateListQuery(query: unknown) {
  return parseQuery(listQuerySchema, query);
}

export function validateDatabaseQuery(query: unknown) {
  return parseQuery(databaseQuerySchema, query);
}

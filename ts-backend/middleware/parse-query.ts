import { z } from "zod";

export class QueryValidationError extends Error {
  constructor(public readonly issues: z.ZodError["issues"]) {
    super("Invalid query parameters");
  }
}

export function parseQuery<T extends z.ZodType>(schema: T, query: unknown): z.output<T> {
  const result = schema.safeParse(query);
  if (!result.success) throw new QueryValidationError(result.error.issues);
  return result.data;
}

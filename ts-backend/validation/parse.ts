import { z } from "zod";

export class RequestValidationError extends Error {
  constructor(message: string, public readonly issues: z.ZodError["issues"]) {
    super(message);
  }
}

export function parseInput<T extends z.ZodType>(schema: T, input: unknown, message: string): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw new RequestValidationError(message, result.error.issues);
  return result.data;
}

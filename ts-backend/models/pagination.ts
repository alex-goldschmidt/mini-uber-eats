import { z } from "zod";

// Accept only scalar decimal query strings, not arrays or nested query objects.
const positiveInteger = z.string().regex(/^[1-9]\d*$/)
  .transform(Number).pipe(z.number().int().safe().positive());

export const paginationQuerySchema = z.object({
  page: positiveInteger.default(1),
  size: positiveInteger.pipe(z.number().max(100)).default(20),
  order: z.enum(["asc", "desc"]).default("asc"),
}).refine(({ page, size }) => Number.isSafeInteger((page - 1) * size), {
  message: "Pagination offset is too large", path: ["page"],
});

export const listQuerySchema = paginationQuerySchema.safeExtend({
  sortBy: z.enum(["id", "name", "balance"]).default("id"),
}).strict();

export const databaseQuerySchema = paginationQuerySchema.strict();
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;

export const paginationSchema = z.object({
  page: z.number().int().positive(),
  size: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type Pagination = z.infer<typeof paginationSchema>;

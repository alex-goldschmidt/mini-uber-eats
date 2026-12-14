import { z } from "zod";

export const countRowSchema = z.object({ count: z.number().int().nonnegative() });
export const namedRowsSchema = z.array(z.object({ name: z.string() }));

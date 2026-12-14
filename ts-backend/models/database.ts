import { z } from "zod";
import { paginationSchema } from "./pagination.js";

export const databaseSnapshotSchema = z.object({
  tables: z.array(z.object({
    pagination: paginationSchema,
    name: z.string(),
    columns: z.array(z.string()),
    rows: z.array(z.record(z.string(), z.unknown())),
  })),
});

export type DatabaseSnapshot = z.infer<typeof databaseSnapshotSchema>;

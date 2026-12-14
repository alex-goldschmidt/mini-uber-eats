import { z } from "zod";

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  signal?: AbortSignal;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
}

// Components use query/mutation hooks; only this transport layer calls fetch.
export async function apiRequest<T extends z.ZodType>(
  path: string,
  schema: T,
  { signal, method = "GET", body }: RequestOptions = {},
): Promise<z.output<T>> {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const error = z.object({ error: z.string() }).safeParse(await response.json());
      if (error.success) message = error.data.error;
    } catch {
      // A proxy may return an HTML or empty error response.
    }
    throw new ApiError(response.status, message);
  }

  const data: unknown = await response.json();
  return schema.parse(data);
}

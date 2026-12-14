import { HTTP_STATUS } from "../../../shared/http-status.js";
import { QueryClient } from "@tanstack/react-query";
import { ZodError } from "zod";
import { ApiError } from "../api/client";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => {
          if (error instanceof ZodError) return false;
          if (
            error instanceof ApiError &&
            error.status >= HTTP_STATUS.BAD_REQUEST &&
            error.status < HTTP_STATUS.INTERNAL_SERVER_ERROR &&
            error.status !== HTTP_STATUS.TOO_MANY_REQUESTS
          ) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}

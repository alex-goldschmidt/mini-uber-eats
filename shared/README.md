# Shared HTTP status codes

The TypeScript backend, frontend, and tests import `HTTP_STATUS` from `http-status.ts`.

Use named values such as `HTTP_STATUS.CREATED`, `HTTP_STATUS.BAD_REQUEST`, and `HTTP_STATUS.NOT_FOUND` rather than numeric status literals. Add new status codes to this single object as needed. Its keys use SCREAMING_SNAKE_CASE and its literal values are preserved with `as const`.

`HttpStatusName` is `keyof typeof HTTP_STATUS`; `HttpStatusCode` is the union of the corresponding numeric values. External HTTP response statuses remain numbers because another server may return a code outside this application's named set.

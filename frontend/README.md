# Frontend

Run `npm install` and `npm run dev`. Verify with `npm test` and `npm run build`.

All backend reads use TanStack Query hooks from `src/queries/`. The app provides a single QueryClient through QueryClientProvider. Components keep local UI state, such as page and selection; query results are not copied into local state or fetched in effects.

- `src/api/client.ts`: shared HTTP transport, JSON request bodies, HTTP errors, and Zod response validation. This is the only place that calls `fetch`.
- `src/api/models.ts`: response schemas and request parameter types, without type casts.
- `src/pages/`: route screens (`CustomerPage`, `DriverPage`, `DbPage`).
- `src/components/`: reusable UI such as navigation and query status.
- `src/queries/useGetCustomerList.ts`, `useGetDriverList.ts`, and `useGetDatabase.ts`: one backend query hook per file, with reusable query options. Keys include the entity and all page/sort parameters. Query functions pass TanStack's abort signal to the transport.
- `src/queries/client.ts`: 30-second freshness, up to two retries for transient failures, no retries for response schema errors or most HTTP 4xx errors, and no automatic mutation retries.

Paginated screens keep previous results visible during page transitions, label them using the returned page number, and disable pagination while the requested page is pending. Screens display loading, background refresh, offline, error/retry, and empty states. The database viewer starts querying after Load Tables is clicked.

For future write endpoints, add a dedicated `useMutation` hook that calls `apiRequest` with the method and body, validates the response, and invalidates affected entity query keys on success. Components should call the hook's mutation function. `useAddCustomerBalance` connects `BalanceButton` to `POST /api/customers/:id/balance`, then invalidates customer lists and database snapshots. The button accepts a configurable amount and pending/disabled state; the customer page uses $10.

References: [TanStack paginated queries](https://tanstack.com/query/latest/docs/framework/react/guides/paginated-queries) and [query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation).

Name future read hooks `useGetRestaurantList`, `useGetRestaurantMenu`, etc. Keep reusable UI such as a balance button in `components/`, compose it in `pages/`, and put its backend query or mutation hook in `queries/`.

Ordering uses individual `useGetRestaurantList`, `useGetRestaurantMenu`, `useGetDeliveryFee`, and `usePlaceOrder` hooks. Public ordering schemas live in `src/api/ordering-models.ts`. Restaurant and menu lists are paginated; query keys include page, size, sorting, and restaurant ID where applicable. Same-restaurant page transitions keep previous rows visible; switching restaurants clears those placeholder rows. `CustomerOrdering` composes the shared `Pagination` component and the ordering hooks.

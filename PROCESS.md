# Implementation and commit process

The first commit records the application as it existed when Git tracking began. It is a baseline, not a claim that the README is complete. Earlier work was not committed incrementally; do not reconstruct a fictional history.

For each next change:

1. Pick one observable behavior and write its acceptance criteria.
2. Follow the existing boundaries: routes register paths, controllers validate HTTP input and use the error wrapper, services own business logic and transactions, entities define storage, and models define public Zod schemas.
3. Implement the behavior through the API and UI where applicable. Use individual TanStack Query hooks and reusable components. Paginate list reads, allowlist sorting, and bind SQL values. Do not introduce type casts except the approved constant-map/keyof strategy.
4. Run relevant tests, backend typechecking, and the frontend build when applicable. Check negative cases as well as the successful flow. Inspect the diff and spot-check the UI for user-facing changes.
5. Commit that behavior and its tests together, with a title describing the result. Leave unrelated changes out. Record material limitations in the description.

Examples of upcoming commits, in dependency order:

- `refactor: align ordering with backend layer boundaries`: move SQL and order logic out of routes, move schemas into models, remove remaining casts, paginate restaurant/menu lists, and split ordering query hooks.
- `fix: make order placement safe to retry`: persist an idempotency key with a uniqueness constraint; repeated requests must return the original order without charging twice. Verify safe monetary bounds and transaction rollback.
- `feat: show customer orders and history`: paginated, customer-scoped order lists/details, saved metadata, and multiple active orders.
- `feat: let drivers accept one available order`: driver assignment and acceptance timestamp, available orders, transactional acceptance, and a database constraint preventing two active deliveries per driver.
- `feat: complete deliveries and pay participants`: complete an accepted order and credit its restaurant and driver exactly once; repeated or conflicting requests must not pay twice.
- `feat: cancel orders with refunds and payouts`: before acceptance, refund fully; after acceptance, pay participants once. Preserve cancellation and acceptance metadata and expose cancellation to the assigned driver.
- `feat: show driver delivery history`: paginated driver-scoped history with statuses and fees; include current delivery details and controls.

Before implementing post-acceptance cancellation, settle the README's ambiguous phrase "customer loses the fee": it also requires paying the restaurant and driver. Record the agreed refund rule and test it.

Current evidence: backend typechecking, 8 backend tests, 7 frontend tests, and the production frontend build pass at the baseline. These checks do not establish completion of unimplemented flows, retry safety, or concurrent delivery transitions. Order placement currently exists in `ts-backend/routes/ordering.ts`; its layer separation, casts, and unpaginated reads need cleanup before treating it as the pattern for future features.

Use the TypeScript backend for this implementation. The Python backend is retained as the original alternative and does not provide parity with the current frontend.

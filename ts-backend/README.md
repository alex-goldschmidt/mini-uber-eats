# TypeScript backend

Run `npm install` and `npm run dev`. Run `npm run typecheck` to check TypeScript and `npm test` for pagination and endpoint tests.

Requests flow through routes → controllers → services → SQLite.

- `routes/`: HTTP paths and controller registration.
- `controllers/`: HTTP request/response handling. Wrap every method with `wrapController` so thrown errors and rejected promises reach Express error middleware.
- `validation/`: request parameter, query, and body checks. Controllers call these functions; validation failures reach shared error middleware as HTTP 400. Database existence, item ownership, funds, and transaction rules stay in services.
- `services/`: application logic, database queries, and mapping database rows to public models.
- `entities/`: raw SQLite table definitions and database row types.
- `models/`: public Zod schemas and types inferred from those schemas.
- `middleware/`: shared Express middleware, including the final error handler.

`database.ts` opens and initializes SQLite. `app.ts` composes the app with an injected database, and `server.ts` starts listening. The default database path is relative to `database.ts`, so starting from another directory still uses this backend's `data.db`.

The existing endpoints are `GET /api/customers`, `GET /api/drivers`, and `GET /api/db`. Public responses are validated with Zod in the services. The existing database schema is preserved. Customer and driver list responses now include pagination metadata. Restaurant menus and order placement are available through `GET /api/restaurants`, `GET /api/restaurants/:restaurantId/menu`, `GET /api/customers/:customerId/restaurants/:restaurantId/fee`, and `POST /api/orders`. Order placement accepts `{ customerId, restaurantId, items: [{ menuItemId, quantity }] }`, calculates prices and delivery fees on the server, and deducts the customer balance in the same transaction. Two restaurants and their menus are seeded on an empty database. Existing ID-only restaurant/menu tables are upgraded on startup. These ordering endpoints are currently implemented only in the TypeScript backend.

`CREATE TABLE IF NOT EXISTS` initializes missing tables; it does not migrate existing tables when their definitions change.

## Pagination and sorting

`GET /api/customers` and `GET /api/drivers` accept:

| Parameter | Default | Allowed values |
| --- | --- | --- |
| `page` | `1` | Positive safe integer; computed offset must also be safe |
| `size` | `20` | Integer from 1 to 100 |
| `sortBy` | `id` | `id`, `name`, `balance` |
| `order` | `asc` | `asc`, `desc` |

Example: `/api/customers?page=2&size=10&sortBy=name&order=desc`.

Responses have the form `{ items: [...], pagination: { page, size, total, totalPages } }`. Empty results have `totalPages: 0`; pages beyond the end return an empty list. Sorting uses ID as a tie breaker, and rows and totals are read in one transaction.

`GET /api/db` accepts `page`, `size`, and `order` with the same defaults. Each table retains `name`, `columns`, and `rows`, and adds its own `pagination` metadata. The requested page applies independently to every table's rows; the catalog of tables is returned together. Rows are sorted by their columns in schema order. `sortBy` is unavailable for this heterogeneous endpoint.

Invalid, repeated, nested, or unknown parameters return HTTP 400. Limit and offset values are bound parameters. Sort columns and directions use fixed allowlists. The viewer quotes identifiers obtained from SQLite's catalog and binds the table name when reading column metadata.

Do not use type assertions/casts. The only permitted exception is a `keyof typeof` constant-map strategy when needed. Validate unknown values with Zod; infer public model types from schemas.

## Customer/restaurant delivery rates

`customer_restaurants` stores a unique `key` (`VARCHAR`, primary key) and `feePercentage` (`REAL`, constrained to 10–16). Keys use `${customerId}:${restaurantId}`. A stored value of `12` means 12%, so the delivery fee is `5 + itemsCost * feePercentage / 100` in dollars.

`getOrCreateCustomerRestaurantFee` persists a random floating-point percentage from 10 (inclusive) to 16 (exclusive) on first lookup and reuses the saved percentage thereafter. For example, `12.25` means 12.25%. Queries bind values, and conflicting inserts preserve the original rate. Pair existence must be validated by the ordering flow; the encoded key does not enforce foreign keys.

## Add customer balance

`POST /api/customers/:id/balance` accepts `{ "amount": 10 }` and returns the updated customer. Amounts must be positive numeric monetary values with at most two decimal places. The update computes in integer cents inside a transaction before saving to the existing balance column. Invalid requests return 400; missing customers return 404.

## Ordering data flow

`routes/ordering.ts` registers paths → the controller invokes `validation/ordering.ts` → the service executes business rules and parameterized SQL → the controller sends the validated public result. `models/order.ts` and `models/restaurant.ts` define public schemas. `services/order.service.ts` owns the placement transaction: load trusted prices, verify item ownership, calculate amounts, persist snapshots, and deduct the customer balance. Errors pass through `wrapController` to shared middleware.

## Restaurant and menu pagination

`GET /api/restaurants` accepts `page`, `size`, `order`, and `sortBy=id|name` (default `name`). `GET /api/restaurants/:restaurantId/menu` accepts the same parameters with `sortBy=id|name|price` (default `id`). Both return `{ items, pagination: { page, size, total, totalPages } }`. Defaults are page 1, size 20, ascending; maximum size is 100. Sorting has an ID tie breaker. Menu totals are scoped to the restaurant; an unknown restaurant returns 404. All request checks run through `validation/ordering.ts`.

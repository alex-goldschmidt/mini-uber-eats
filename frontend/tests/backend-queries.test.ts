import { HTTP_STATUS } from "../../shared/http-status.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";
import { apiRequest, ApiError } from "../src/api/client";
import { peoplePageSchema, type ListParameters } from "../src/api/models";
import { createQueryClient } from "../src/queries/client";
import { customersQueryOptions } from "../src/queries/useGetCustomerList";
import { driversQueryOptions } from "../src/queries/useGetDriverList";

const parameters: ListParameters = { page: 1, size: 20, sortBy: "id", order: "asc" };
const page = {
  items: [{ id: 1, name: "Alice", balance: 100 }],
  pagination: { page: 1, size: 20, total: 1, totalPages: 1 },
};

test("queries deduplicate, cache, and separate pages, sorting and entities", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json(page));
  const client = createQueryClient();
  try {
    const options = customersQueryOptions(parameters);
    const [first, second] = await Promise.all([client.fetchQuery(options), client.fetchQuery(options)]);
    assert.deepEqual(first, page);
    assert.deepEqual(second, page);
    await client.fetchQuery(options);
    assert.equal(request.mock.callCount(), 1);
    await client.fetchQuery(customersQueryOptions({ ...parameters, page: 2 }));
    await client.fetchQuery(customersQueryOptions({ ...parameters, order: "desc" }));
    await client.fetchQuery(driversQueryOptions(parameters));
    assert.equal(request.mock.callCount(), 4);
  } finally { client.clear(); }
});

test("HTTP 400 and invalid response bodies fail without retries", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ error: "Invalid query parameters" }, { status: HTTP_STATUS.BAD_REQUEST }));
  const client = createQueryClient();
  try {
    await assert.rejects(client.fetchQuery(customersQueryOptions(parameters)), error =>
      error instanceof ApiError && error.status === HTTP_STATUS.BAD_REQUEST && error.message === "Invalid query parameters");
    assert.equal(request.mock.callCount(), 1);
    request.mock.mockImplementation(async () => Response.json({ items: "invalid" }));
    await assert.rejects(client.fetchQuery(customersQueryOptions(parameters)), ZodError);
    assert.equal(request.mock.callCount(), 2);
  } finally { client.clear(); }
});

test("temporary server failures retry with a bounded attempt count", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response("Unavailable", { status: HTTP_STATUS.SERVICE_UNAVAILABLE }));
  const client = createQueryClient();
  try {
    await assert.rejects(client.fetchQuery({ ...customersQueryOptions(parameters), retryDelay: 0 }), error =>
      error instanceof ApiError && error.status === HTTP_STATUS.SERVICE_UNAVAILABLE);
    assert.equal(request.mock.callCount(), 3);
  } finally { client.clear(); }
});

test("query cancellation aborts the underlying request", async (t) => {
  let aborted = false;
  t.mock.method(globalThis, "fetch", (_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    const signal = init?.signal;
    assert.ok(signal);
    signal.addEventListener("abort", () => {
      aborted = true;
      reject(signal.reason);
    }, { once: true });
  }));
  const client = createQueryClient();
  try {
    const options = customersQueryOptions(parameters);
    const rejection = assert.rejects(client.fetchQuery(options));
    await client.cancelQueries({ queryKey: options.queryKey });
    await rejection;
    assert.equal(aborted, true);
    assert.equal(client.getQueryData(options.queryKey), undefined);
  } finally { client.clear(); }
});

test("the shared transport serializes mutation bodies and validates responses", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(input, "/api/example");
    assert.equal(init?.method, "POST");
    assert.deepEqual(init?.headers, { "Content-Type": "application/json" });
    assert.equal(init?.body, JSON.stringify({ amount: 10 }));
    return Response.json(page);
  });
  assert.deepEqual(await apiRequest("/example", peoplePageSchema, { method: "POST", body: { amount: 10 } }), page);
});

test("balance mutation posts the configured amount and validates the updated customer", async (t) => {
  const { addCustomerBalanceOptions } = await import("../src/queries/useAddCustomerBalance");
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(input, "/api/customers/1/balance");
    assert.equal(init?.method, "POST");
    assert.equal(init?.body, JSON.stringify({ amount: 12.25 }));
    return Response.json({ id: 1, name: "Alice", balance: 112.25 });
  });
  const client = createQueryClient();
  try {
    const mutation = client.getMutationCache().build(client, addCustomerBalanceOptions());
    assert.deepEqual(await mutation.execute({ customerId: 1, amount: 12.25 }), { id: 1, name: "Alice", balance: 112.25 });
  } finally { client.clear(); }
});

test("balance mutations are not automatically retried after a failure", async (t) => {
  const { addCustomerBalanceOptions } = await import("../src/queries/useAddCustomerBalance");
  const request = t.mock.method(globalThis, "fetch", async () => new Response("Unavailable", { status: HTTP_STATUS.SERVICE_UNAVAILABLE }));
  const client = createQueryClient();
  try {
    const mutation = client.getMutationCache().build(client, addCustomerBalanceOptions());
    await assert.rejects(mutation.execute({ customerId: 1, amount: 10 }), ApiError);
    assert.equal(request.mock.callCount(), 1);
  } finally { client.clear(); }
});

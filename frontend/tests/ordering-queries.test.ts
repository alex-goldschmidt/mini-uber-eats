import { HTTP_STATUS } from "../../shared/http-status.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryObserver } from "@tanstack/react-query";
import { createQueryClient } from "../src/queries/client";
import { restaurantListQueryOptions } from "../src/queries/useGetRestaurantList";
import { restaurantMenuQueryOptions } from "../src/queries/useGetRestaurantMenu";
import { placeOrderMutationOptions } from "../src/queries/usePlaceOrder";
import type { MenuListParameters, RestaurantListParameters } from "../src/api/ordering-models";

const list: RestaurantListParameters = { page: 1, size: 20, sortBy: "name", order: "asc" };
const menu: MenuListParameters = { page: 1, size: 20, sortBy: "id", order: "asc" };
const pagination = { page: 1, size: 20, total: 2, totalPages: 1 };

test("restaurant cache keys and URLs include pagination and sorting", async (t) => {
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return Response.json({ items: [], pagination });
  });
  const client = createQueryClient();
  try {
    await client.fetchQuery(restaurantListQueryOptions(list));
    await client.fetchQuery(restaurantListQueryOptions(list));
    await client.fetchQuery(restaurantListQueryOptions({ ...list, page: 2 }));
    await client.fetchQuery(restaurantListQueryOptions({ ...list, order: "desc" }));
    await client.fetchQuery(restaurantMenuQueryOptions(1, { ...menu, sortBy: "price" }));
    await client.fetchQuery(restaurantMenuQueryOptions(2, menu));
    assert.deepEqual(urls, [
      "/api/restaurants?page=1&size=20&sortBy=name&order=asc",
      "/api/restaurants?page=2&size=20&sortBy=name&order=asc",
      "/api/restaurants?page=1&size=20&sortBy=name&order=desc",
      "/api/restaurants/1/menu?page=1&size=20&sortBy=price&order=asc",
      "/api/restaurants/2/menu?page=1&size=20&sortBy=id&order=asc",
    ]);
  } finally { client.clear(); }
});

test("menu pagination keeps same-restaurant rows but restaurant switches clear them", async (t) => {
  const client = createQueryClient();
  const initial = { items: [{ id: 1, name: "Pizza", price: 12 }], pagination };
  client.setQueryData(restaurantMenuQueryOptions(1, menu).queryKey, initial);
  t.mock.method(globalThis, "fetch", (_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("Aborted")), { once: true });
  }));
  const observer = new QueryObserver(client, restaurantMenuQueryOptions(1, menu));
  const unsubscribe = observer.subscribe(() => {});
  try {
    observer.setOptions(restaurantMenuQueryOptions(1, { ...menu, page: 2 }));
    assert.equal(observer.getCurrentResult().isPlaceholderData, true);
    assert.deepEqual(observer.getCurrentResult().data, initial);
    observer.setOptions(restaurantMenuQueryOptions(2, menu));
    assert.equal(observer.getCurrentResult().isPlaceholderData, false);
    assert.equal(observer.getCurrentResult().data, undefined);
  } finally { unsubscribe(); observer.destroy(); client.clear(); }
});

test("placement sends only identifiers and quantities and does not automatically retry", async (t) => {
  const body = { customerId: 1, restaurantId: 2, items: [{ menuItemId: 3, quantity: 2 }] };
  const request = t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(input, "/api/orders");
    assert.equal(init?.method, "POST");
    assert.deepEqual(JSON.parse(String(init?.body)), body);
    return Response.json({ id: 5, total: 30 });
  });
  const client = createQueryClient();
  try {
    assert.deepEqual(await client.getMutationCache().build(client, placeOrderMutationOptions()).execute(body), { id: 5, total: 30 });
    request.mock.mockImplementation(async () => new Response("Unavailable", { status: HTTP_STATUS.SERVICE_UNAVAILABLE }));
    await assert.rejects(client.getMutationCache().build(client, placeOrderMutationOptions()).execute(body));
    assert.equal(request.mock.callCount(), 2);
  } finally { client.clear(); }
});

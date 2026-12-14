import { useState } from "react";
import { useGetRestaurantList } from "../queries/useGetRestaurantList";
import { useGetRestaurantMenu } from "../queries/useGetRestaurantMenu";
import { useGetDeliveryFee } from "../queries/useGetDeliveryFee";
import { usePlaceOrder } from "../queries/usePlaceOrder";
import type { Restaurant } from "../api/ordering-models";
import Pagination from "./Pagination";
import QueryStatus from "./QueryStatus";

export default function CustomerOrdering({ customerId, balance, disabled }: { customerId: number; balance: number; disabled: boolean }) {
  const [restaurantPage, setRestaurantPage] = useState(1);
  const [menuPage, setMenuPage] = useState(1);
  const restaurants = useGetRestaurantList({ page: restaurantPage, size: 20, sortBy: "name", order: "asc" });
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const restaurantId = selectedRestaurant?.id ?? null;
  const [cart, setCart] = useState<{ id: number; name: string; price: number; quantity: number }[]>([]);
  const menu = useGetRestaurantMenu(restaurantId, { page: menuPage, size: 20, sortBy: "id", order: "asc" });
  const fee = useGetDeliveryFee(customerId, restaurantId);
  const order = usePlaceOrder();
  const subtotal = Math.round(cart.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
  const delivery = fee.data ? Math.round((5 + subtotal * fee.data.feePercentage / 100) * 100) / 100 : null;
  const total = delivery === null ? null : Math.round((subtotal + delivery) * 100) / 100;
  const locked = disabled || order.isPending;

  return (
    <section>
      <h2>Restaurants</h2>
      <QueryStatus {...restaurants} retry={() => { void restaurants.refetch(); }} />
      {restaurants.isSuccess && restaurants.data.items.length === 0 && <p>No restaurants available.</p>}
      <label>Choose restaurant: <select value={restaurantId ?? ""} disabled={locked || restaurants.isPlaceholderData} onChange={event => {
        setSelectedRestaurant(restaurants.data?.items.find(restaurant => restaurant.id === Number(event.target.value)) ?? null);
        setMenuPage(1);
        setCart([]);
        order.reset();
      }}>
        <option value="">Select a restaurant</option>
        {selectedRestaurant && !restaurants.data?.items.some(restaurant => restaurant.id === restaurantId) && (
          <option value={selectedRestaurant.id}>{selectedRestaurant.name}</option>
        )}
        {restaurants.data?.items.map(restaurant => <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>)}
      </select></label>
      <Pagination page={restaurants.data?.pagination.page ?? restaurantPage}
        totalPages={restaurants.data?.pagination.totalPages ?? 0}
        disabled={locked || restaurants.isFetching || restaurants.isPlaceholderData || restaurants.isPaused}
        onPageChange={setRestaurantPage} />
      <p>Changing restaurants clears the cart.</p>
      {restaurantId !== null && <>
        <h2>Menu</h2>
        <QueryStatus {...menu} retry={() => { void menu.refetch(); }} />
        {menu.isSuccess && menu.data.items.length === 0 && <p>No menu items available.</p>}
        <ul>{menu.data?.items.map(item => <li key={item.id}>
          {item.name} — ${item.price.toFixed(2)}{" "}
          <button disabled={locked || menu.isPlaceholderData || menu.isPaused} onClick={() => {
            order.reset();
            setCart(current => current.some(entry => entry.id === item.id)
              ? current.map(entry => entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry)
              : [...current, { ...item, quantity: 1 }]);
          }}>Add {item.name}</button>
        </li>)}</ul>
        <Pagination page={menu.data?.pagination.page ?? menuPage}
          totalPages={menu.data?.pagination.totalPages ?? 0}
          disabled={locked || menu.isFetching || menu.isPlaceholderData || menu.isPaused}
          onPageChange={setMenuPage} />
        <h2>Cart</h2>
        {cart.length === 0 ? <p>Your cart is empty.</p> : <>
          <ul>{cart.map(item => <li key={item.id}>
            {item.name} × {item.quantity} — ${(item.price * item.quantity).toFixed(2)}{" "}
            <button disabled={locked} onClick={() => {
              order.reset();
              setCart(current => current.flatMap(entry => entry.id !== item.id ? [entry]
                : entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : []));
            }}>Remove one {item.name}</button>
          </li>)}</ul>
          <QueryStatus {...fee} retry={() => { void fee.refetch(); }} />
          <p>Items: ${subtotal.toFixed(2)}</p>
          {delivery !== null && total !== null && <>
            <p>Delivery: ${delivery.toFixed(2)}</p>
            <p>Total: <strong>${total.toFixed(2)}</strong></p>
            {total > balance && <p role="alert">Insufficient balance to place this order.</p>}
          </>}
          <button disabled={locked || total === null || total > balance || fee.isError || menu.isError} onClick={() => {
            order.mutate({ customerId, restaurantId, items: cart.map(item => ({ menuItemId: item.id, quantity: item.quantity })) },
              { onSuccess: () => setCart([]) });
          }}>{order.isPending ? "Placing order…" : "Place order"}</button>
        </>}
      </>}
      {order.isPaused && <p role="status">Waiting for a network connection…</p>}
      {order.error && <p role="alert">{order.error.message}</p>}
      {order.isSuccess && <p role="status">Order #{order.data.id} placed for ${order.data.total.toFixed(2)}.</p>}
    </section>
  );
}

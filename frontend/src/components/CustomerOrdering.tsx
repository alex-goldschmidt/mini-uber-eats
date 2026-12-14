import { useState } from "react";
import { useRestaurants, useMenu, useDeliveryFee, usePlaceOrder } from "../queries/useOrdering";
import QueryStatus from "./QueryStatus";

export default function CustomerOrdering({ customerId, balance, disabled }: { customerId: number; balance: number; disabled: boolean }) {
  const restaurants = useRestaurants();
  const [restaurantId, setRestaurantId] = useState<number | null>(null);
  const [cart, setCart] = useState<{ id: number; name: string; price: number; quantity: number }[]>([]);
  const menu = useMenu(restaurantId);
  const fee = useDeliveryFee(customerId, restaurantId);
  const order = usePlaceOrder();
  const subtotal = Math.round(cart.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
  const delivery = fee.data ? Math.round((5 + subtotal * fee.data.feePercentage / 100) * 100) / 100 : null;
  const total = delivery === null ? null : Math.round((subtotal + delivery) * 100) / 100;
  const locked = disabled || order.isPending;

  return (
    <section>
      <h2>Restaurants</h2>
      <QueryStatus {...restaurants} retry={() => { void restaurants.refetch(); }} />
      {restaurants.isSuccess && restaurants.data.length === 0 && <p>No restaurants available.</p>}
      <label>Choose restaurant: <select value={restaurantId ?? ""} disabled={locked} onChange={event => {
        setRestaurantId(event.target.value ? Number(event.target.value) : null);
        setCart([]);
        order.reset();
      }}>
        <option value="">Select a restaurant</option>
        {restaurants.data?.map(restaurant => <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>)}
      </select></label>
      <p>Changing restaurants clears the cart.</p>
      {restaurantId !== null && <>
        <h2>Menu</h2>
        <QueryStatus {...menu} retry={() => { void menu.refetch(); }} />
        {menu.isSuccess && menu.data.length === 0 && <p>No menu items available.</p>}
        <ul>{menu.data?.map(item => <li key={item.id}>
          {item.name} — ${item.price.toFixed(2)}{" "}
          <button disabled={locked} onClick={() => {
            order.reset();
            setCart(current => current.some(entry => entry.id === item.id)
              ? current.map(entry => entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry)
              : [...current, { ...item, quantity: 1 }]);
          }}>Add {item.name}</button>
        </li>)}</ul>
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
      {order.error && <p role="alert">{order.error.message}</p>}
      {order.isSuccess && <p role="status">Order #{order.data.id} placed for ${order.data.total.toFixed(2)}.</p>}
    </section>
  );
}

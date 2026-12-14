import { useState } from "react";
import { useGetCustomerList } from "../queries/useGetCustomerList";
import QueryStatus from "../components/QueryStatus";
import BalanceButton from "../components/BalanceButton";
import { useAddCustomerBalance } from "../queries/useAddCustomerBalance";

import CustomerOrdering from "../components/CustomerOrdering";

export default function CustomerPage() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const balance = useAddCustomerBalance();
  const query = useGetCustomerList({ page, size: 20, sortBy: "id", order: "asc" });
  const customers = query.data?.items ?? [];
  const totalPages = query.data?.pagination.totalPages ?? 0;
  const selected = customers.find((person) => person.id === selectedId) ?? customers[0];
  const changingPage = query.isFetching || query.isPlaceholderData || balance.isPending;

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Customer</h1>
      <QueryStatus error={query.error} isPending={query.isPending} isFetching={query.isFetching}
        isPaused={query.isPaused} retry={() => { void query.refetch(); }} />
      {query.isSuccess && customers.length === 0 && <p>No customers found.</p>}

      <label>
        Select customer:{" "}
        <select disabled={changingPage || !selected} value={selected?.id ?? ""} onChange={(e) => setSelectedId(Number(e.target.value))}>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <div style={{ marginTop: 12 }}>
        <button disabled={changingPage || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span> Page {query.data?.pagination.page ?? page} of {Math.max(1, totalPages)} </span>
        <button disabled={changingPage || page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>

      {selected && (
        <p>Balance: <strong>${selected.balance.toFixed(2)}</strong></p>
      )}

      {selected && (
        <BalanceButton amount={10} isPending={balance.isPending}
          disabled={changingPage || query.isPaused}
          onAdd={(amount) => balance.mutate({ customerId: selected.id, amount })} />
      )}
      {balance.isPaused && <p role="status">Waiting for a network connection…</p>}
      {balance.error && <p role="alert">{balance.error.message}</p>}
      {selected && <CustomerOrdering key={selected.id} customerId={selected.id} balance={selected.balance} disabled={changingPage} />}
      {/* TODO: active orders, order history */}
    </div>
  );
}

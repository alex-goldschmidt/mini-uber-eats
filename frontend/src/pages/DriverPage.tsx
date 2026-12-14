import { useState } from "react";
import { useGetDriverList } from "../queries/useGetDriverList";
import QueryStatus from "../components/QueryStatus";

export default function DriverPage() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const query = useGetDriverList({ page, size: 20, sortBy: "id", order: "asc" });
  const drivers = query.data?.items ?? [];
  const totalPages = query.data?.pagination.totalPages ?? 0;
  const selected = drivers.find((person) => person.id === selectedId) ?? drivers[0];
  const changingPage = query.isFetching || query.isPlaceholderData;

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Driver</h1>
      <QueryStatus error={query.error} isPending={query.isPending} isFetching={query.isFetching}
        isPaused={query.isPaused} retry={() => { void query.refetch(); }} />
      {query.isSuccess && drivers.length === 0 && <p>No drivers found.</p>}

      <label>
        Select driver:{" "}
        <select disabled={changingPage || !selected} value={selected?.id ?? ""} onChange={(e) => setSelectedId(Number(e.target.value))}>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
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

      {/* TODO: available orders, accept order */}
      {/* TODO: current delivery, finish button */}
      {/* TODO: delivery history */}
    </div>
  );
}

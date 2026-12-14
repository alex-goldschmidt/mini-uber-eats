import { useState } from "react";
import { useGetDatabase } from "../queries/useGetDatabase";
import QueryStatus from "../components/QueryStatus";

export default function DbPage() {
  const [page, setPage] = useState(1);
  const [enabled, setEnabled] = useState(false);
  const query = useGetDatabase({ page, size: 20, order: "asc" }, enabled);
  const tables = enabled ? query.data?.tables : undefined;
  const loading = query.isFetching || query.isPlaceholderData;

  function loadDb() {
    if (enabled) void query.refetch();
    else setEnabled(true);
  }

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Database Viewer</h1>
      <button onClick={loadDb} disabled={loading}>
        {loading ? "Loading..." : "Load Tables"}
      </button>

      {enabled && <QueryStatus error={query.error} isPending={query.isPending} isFetching={query.isFetching}
        isPaused={query.isPaused} retry={() => { void query.refetch(); }} />}
      {enabled && query.isSuccess && tables?.length === 0 && <p>No tables found.</p>}
      {tables && (
        <div style={{ marginTop: 12 }}>
          <button disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span> Page {query.data?.tables[0]?.pagination.page ?? page} </span>
          <button disabled={loading || !tables.some(table => table.pagination.totalPages > page)} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {tables?.map((table) => (
        <div key={table.name} style={{ marginTop: 24 }}>
          <h2>{table.name}</h2>
          {table.rows.length === 0 ? (
            <p>No rows</p>
          ) : (
            <table style={{ borderCollapse: "collapse", width: "100%" }}>
              <thead>
                <tr>
                  {table.columns.map((col) => (
                    <th key={col} style={{ border: "1px solid #ccc", padding: "6px 12px", textAlign: "left", background: "#f5f5f5" }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i}>
                    {table.columns.map((col) => (
                      <td key={col} style={{ border: "1px solid #ccc", padding: "6px 12px" }}>
                        {String(row[col] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
}

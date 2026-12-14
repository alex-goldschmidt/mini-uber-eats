interface QueryStatusProps {
  error: Error | null;
  isPending: boolean;
  isFetching: boolean;
  isPaused: boolean;
  retry: () => void;
}

export default function QueryStatus({ error, isPending, isFetching, isPaused, retry }: QueryStatusProps) {
  return (
    <>
      {isPaused ? <p role="status">Waiting for a network connection…</p>
        : isPending ? <p role="status">Loading…</p>
        : isFetching ? <p role="status">Updating…</p> : null}
      {error && (
        <div role="alert">
          <p>{error.message}</p>
          <button disabled={isFetching || isPaused} onClick={retry}>Try again</button>
        </div>
      )}
    </>
  );
}

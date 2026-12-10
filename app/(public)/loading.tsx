export default function PublicLoading() {
  return (
    <div
      className="mx-auto w-full max-w-7xl space-y-8 px-4 py-10 sm:px-6"
      role="status"
      aria-label="Loading page"
    >
      <span className="sr-only">Loading page content…</span>
      <div className="h-10 w-64 animate-pulse rounded bg-[var(--muted)]" />
      <div className="h-40 animate-pulse rounded-xl bg-[var(--muted)]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-52 animate-pulse rounded-xl bg-[var(--muted)]" />
        ))}
      </div>
    </div>
  );
}

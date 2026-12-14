/** Placeholder shown while a polling board renders its first server payload. */
export function BoardSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-7 w-40 animate-pulse rounded-md bg-line/60" />
      <div className="h-4 w-56 animate-pulse rounded-md bg-line/40" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
            <div className="h-4 w-24 animate-pulse rounded bg-line/60" />
            <div className="h-3 w-full animate-pulse rounded bg-line/40" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-line/40" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-line/30" />
          </div>
        ))}
      </div>
      <p className="sr-only" role="status">
        Memuat data…
      </p>
    </div>
  );
}

import { ProductCardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function DealsLoading() {
  return (
    <div role="status" aria-label="Loading deals">
      <span className="sr-only">Loading active deals…</span>

      <div className="bg-[var(--navy-950)] py-10">
        <div className="mx-auto max-w-7xl space-y-3 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-4 w-28 bg-white/15" />
          <Skeleton className="h-9 w-72 bg-white/20" />
          <Skeleton className="h-4 w-96 bg-white/15" />
        </div>
      </div>

      {/* Bin sale pricing strip */}
      <div className="bg-[var(--navy-900)] py-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          {Array.from({ length: 3 }, (_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-xl bg-white/10" />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <Skeleton className="h-7 w-48" />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


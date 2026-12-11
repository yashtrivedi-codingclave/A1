import { ProductCardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <div role="status" aria-label="Loading page">
      <span className="sr-only">Loading page content…</span>

      {/* Hero / Page Header skeleton */}
      <div className="bg-[var(--hero-bg,var(--navy-950))] py-12">
        <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-4 w-32 bg-white/15" />
          <Skeleton className="h-9 w-72 bg-white/20 sm:w-96" />
          <Skeleton className="h-4 w-full max-w-xl bg-white/15" />
        </div>
      </div>

      {/* Category pills + grid skeleton */}
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }, (_, idx) => (
            <Skeleton key={idx} className="h-8 w-24 rounded-full" />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}

import { ProductCardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function ShopLoading() {
  return (
    <div role="status" aria-label="Loading shop inventory">
      <span className="sr-only">Loading shop inventory…</span>

      <div className="bg-[var(--navy-950)] py-10">
        <div className="mx-auto max-w-7xl space-y-3 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-4 w-28 bg-white/15" />
          <Skeleton className="h-9 w-64 bg-white/20" />
          <Skeleton className="h-4 w-80 bg-white/15" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Search & Sort toolbar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-full max-w-md rounded-lg" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-40 rounded-lg" />
          </div>
        </div>

        {/* Category filter chips */}
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 7 }, (_, idx) => (
            <Skeleton key={idx} className="h-8 w-24 rounded-full" />
          ))}
        </div>

        {/* Product grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}


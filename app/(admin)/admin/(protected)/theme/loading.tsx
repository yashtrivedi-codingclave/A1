import { Skeleton } from "@/components/ui/skeleton";

export default function AdminThemeLoading() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading theme settings">
      <span className="sr-only">Loading theme settings…</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-5 w-36" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4"
            >
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-14 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
        <Skeleton className="h-5 w-44" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}


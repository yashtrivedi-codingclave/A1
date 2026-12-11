"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useRef, useTransition, useState } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { triggerNavigationProgress } from "@/components/layout/navigation-progress";

export function ShopSearch({ initialQ = "" }: { initialQ?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [value, setValue] = useState(initialQ);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(null);

  // Keep in sync if URL changes externally
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setValue(urlQuery);
  }

  function navigate(q: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (q) {
      params.set("q", q);
    } else {
      params.delete("q");
    }
    params.delete("page");
    triggerNavigationProgress();
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setValue(q);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(q), 400);
  }

  function handleClear() {
    setValue("");
    if (timer.current) clearTimeout(timer.current);
    navigate("");
  }

  return (
    <div className="relative w-full max-w-md">
      <Search
        size={15}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={handleChange}
        placeholder="Search products…"
        aria-label="Search products"
        className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-white py-2 pl-9 pr-9 text-sm placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
      />
      {isPending && (
        <Loader2
          size={14}
          className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[var(--muted-foreground)]"
          aria-hidden
        />
      )}
      {!isPending && value && (
        <button
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

"use client";
import { useState, useRef, useEffect } from "react";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    setQ("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) { close(); return; }
    router.push(`/shop?q=${encodeURIComponent(term)}`);
    close();
  }

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={cn("flex items-center", className)}>
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="rounded p-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          aria-label="Search products"
        >
          <Search size={18} aria-hidden />
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-center gap-1">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none"
              aria-hidden
            />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products…"
              className="w-44 lg:w-60 rounded-lg bg-white/10 border border-white/20 pl-8 pr-3 py-1.5 text-sm text-white placeholder-white/50 outline-none focus:bg-white/15 focus:border-white/40 transition"
              autoComplete="off"
            />
          </div>
          <button
            type="button"
            onClick={close}
            className="p-1.5 text-white/60 hover:text-white transition-colors"
            aria-label="Close search"
          >
            <X size={16} aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}

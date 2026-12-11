"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronDown } from "lucide-react";
import { toast } from "react-toastify";
import { useBulkUpdateProductsMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

const STATUSES = ["ACTIVE", "DRAFT", "SOLD_OUT", "ARCHIVED"] as const;

export function useBulkSelect() {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll(ids: string[]) {
    setSelected((prev) => (prev.size === ids.length ? new Set() : new Set(ids)));
  }

  function clear() { setSelected(new Set()); }

  return { selected, toggle, toggleAll, clear };
}

export function BulkActionsBar({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const [bulkUpdate, { isLoading: pending }] = useBulkUpdateProductsMutation();
  const [showMenu, setShowMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ids.length === 0) return null;

  async function applyStatus(status: string) {
    setShowMenu(false);
    setError(null);
    try {
      await bulkUpdate({ ids, status }).unwrap();
      toast.success(`Updated ${ids.length} ${ids.length === 1 ? "product" : "products"}`);
      onDone();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not update products. Please try again.");
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-[var(--navy-900)] text-white px-4 py-2.5 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
      <span className="text-sm font-medium">{ids.length} selected</span>
      {error && <span role="alert" className="max-w-56 text-xs text-red-200">{error}</span>}
      <div className="relative">
        <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 gap-1"
          onClick={() => setShowMenu((v) => !v)} disabled={pending}>
          {pending ? (
            <><Loader2 size={13} className="animate-spin" /> Updating…</>
          ) : (
            <>Set Status <ChevronDown size={13} /></>
          )}
        </Button>
        {showMenu && (
          <div className="absolute bottom-full mb-1 left-0 rounded-lg bg-white text-[var(--foreground)] shadow-xl border border-[var(--border)] py-1 w-36">
            {STATUSES.map((s) => (
              <button key={s} onClick={() => applyStatus(s)}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--muted)] capitalize">
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        )}
      </div>
      <button onClick={onDone} className="ml-2 text-xs opacity-70 hover:opacity-100">✕</button>
    </div>
  );
}

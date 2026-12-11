"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleLeft, ToggleRight, Trash2, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { toggleDeal, deleteDeal } from "./actions";

export function DealRowActions({ id, isActive }: { id: string; isActive: boolean }) {
  const [loading, setLoading] = useState<string | null>(null);

  async function toggle() {
    setLoading("toggle");
    try {
      await toggleDeal(id, !isActive);
      toast.success(isActive ? "Deal deactivated" : "Deal activated");
    } catch {
      toast.error("Could not update deal.");
    } finally {
      setLoading(null);
    }
  }

  async function remove() {
    if (!confirm("Delete this deal?")) return;
    setLoading("delete");
    try {
      await deleteDeal(id);
      toast.success("Deal deleted");
    } catch {
      toast.error("Could not delete deal.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" onClick={toggle} disabled={!!loading}
        title={isActive ? "Deactivate" : "Activate"}
        className={isActive ? "text-[var(--navy-600)]" : "text-[var(--muted-foreground)]"}>
        {loading === "toggle" ? <Loader2 size={14} className="animate-spin" /> :
          isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
      </Button>
      <Button variant="ghost" size="icon" onClick={remove} disabled={!!loading}
        className="text-[var(--red-600)] hover:bg-[var(--red-50)]">
        {loading === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
      </Button>
    </div>
  );
}

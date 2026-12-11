"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleLeft, ToggleRight, Trash2, Loader2, Pencil } from "lucide-react";
import { toast } from "react-toastify";
import { toggleDeal, deleteDeal } from "./actions";
import { DealFormBody, type DealProductOption, type EditableDeal } from "./deal-create-form";

interface DealRowActionsProps {
  deal: EditableDeal;
  products: DealProductOption[];
}

export function DealRowActions({ deal, products }: DealRowActionsProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  async function toggle() {
    setLoading("toggle");
    try {
      await toggleDeal(deal.id, !deal.isActive);
      toast.success(deal.isActive ? "Deal deactivated" : "Deal activated");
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
      await deleteDeal(deal.id);
      toast.success("Deal deleted");
    } catch {
      toast.error("Could not delete deal.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setEditing(true)}
          disabled={!!loading}
          title="Edit deal"
        >
          <Pencil size={14} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          disabled={!!loading}
          title={deal.isActive ? "Deactivate" : "Activate"}
          className={deal.isActive ? "text-[var(--navy-600)]" : "text-[var(--muted-foreground)]"}
        >
          {loading === "toggle" ? (
            <Loader2 size={14} className="animate-spin" />
          ) : deal.isActive ? (
            <ToggleRight size={14} />
          ) : (
            <ToggleLeft size={14} />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={remove}
          disabled={!!loading}
          className="text-[var(--red-600)] hover:bg-[var(--red-50)]"
        >
          {loading === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        </Button>
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
          onClick={() => setEditing(false)}
        >
          <div className="w-full max-w-2xl my-8" onClick={(e) => e.stopPropagation()}>
            <DealFormBody
              products={products}
              initialDeal={deal}
              onClose={() => setEditing(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}

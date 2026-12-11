"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { updateLeadStatus } from "./actions";

const STATUSES = ["NEW", "CONTACTED", "CLOSED"] as const;

export function LeadStatusSelect({ id, current }: { id: string; current: string }) {
  const [loading, setLoading] = useState(false);

  async function change(status: "NEW" | "CONTACTED" | "CLOSED") {
    if (status === current) return;
    setLoading(true);
    try {
      await updateLeadStatus(id, status);
      toast.success("Lead status updated");
    } catch {
      toast.error("Could not update lead status");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-1">
      {loading && <Loader2 size={12} className="animate-spin text-[var(--muted-foreground)]" />}
      <select
        defaultValue={current}
        onChange={(e) => change(e.target.value as "NEW" | "CONTACTED" | "CLOSED")}
        disabled={loading}
        className="rounded border border-[var(--border)] bg-white px-2 py-1 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[var(--navy-500)]"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
        ))}
      </select>
    </div>
  );
}

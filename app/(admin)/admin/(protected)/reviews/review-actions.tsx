"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle, Trash2, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { approveReview, deleteReview } from "./actions";

export function ReviewActions({ id, isApproved }: { id: string; isApproved: boolean }) {
  const [loading, setLoading] = useState<string | null>(null);

  async function run(action: "approve" | "delete") {
    setLoading(action);
    try {
      if (action === "approve") {
        await approveReview(id);
        toast.success("Review approved!");
      } else {
        await deleteReview(id);
        toast.success("Review deleted");
      }
    } catch {
      toast.error("Could not update review.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex items-center gap-1.5 mt-2">
      {!isApproved && (
        <Button
          variant="outline"
          size="sm"
          disabled={!!loading}
          onClick={() => run("approve")}
          className="text-[var(--navy-700)] border-[var(--navy-200)] hover:bg-[var(--navy-50)]"
        >
          {loading === "approve" ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
          Approve
        </Button>
      )}
      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => run("delete")}
        className="text-[var(--red-700)] border-[var(--red-200)] hover:bg-[var(--red-50)]"
      >
        {loading === "delete" ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
        Delete
      </Button>
    </div>
  );
}

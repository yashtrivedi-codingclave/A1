"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CheckCircle, EyeOff, Trash2, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { approveReview, unapproveReview, deleteReview } from "./actions";

export function ReviewActions({ id, isApproved }: { id: string; isApproved: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function run(action: "approve" | "unapprove" | "delete") {
    if (action === "delete" && !confirm("Delete this review? This cannot be undone.")) return;
    setLoading(action);
    try {
      if (action === "approve") {
        await approveReview(id);
        toast.success("Review approved and live on product page!");
      } else if (action === "unapprove") {
        await unapproveReview(id);
        toast.success("Review hidden from public page");
      } else {
        await deleteReview(id);
        toast.success("Review deleted");
      }
      router.refresh();
    } catch {
      toast.error("Could not update review.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex items-center gap-1.5 mt-2">
      {!isApproved ? (
        <Button
          variant="outline"
          size="sm"
          disabled={!!loading}
          onClick={() => run("approve")}
          className="text-[var(--navy-700)] border-[var(--navy-200)] hover:bg-[var(--navy-50)] hover:text-[var(--navy-900)]"
        >
          {loading === "approve" ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
          {loading === "approve" ? "Approving…" : "Approve"}
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={!!loading}
          onClick={() => run("unapprove")}
          className="border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
        >
          {loading === "unapprove" ? <Loader2 size={12} className="animate-spin" /> : <EyeOff size={12} />}
          {loading === "unapprove" ? "Hiding…" : "Hide"}
        </Button>
      )}
      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => run("delete")}
        className="text-red-700 border-red-200 hover:bg-red-50 hover:text-red-800"
      >
        {loading === "delete" ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
        {loading === "delete" ? "Deleting…" : "Delete"}
      </Button>
    </div>
  );
}

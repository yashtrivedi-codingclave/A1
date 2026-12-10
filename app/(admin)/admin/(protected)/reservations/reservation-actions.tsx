"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  reservationId: string;
  status: string;
  isFeatured: boolean;
}

export function ReservationActions({ reservationId, status, isFeatured }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function act(action: "fulfill" | "cancel" | "extend") {
    setLoading(action);
    await fetch(`/api/admin/reservations/${reservationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setLoading(null);
    router.refresh();
  }

  if (status !== "PENDING") return null;

  return (
    <div className="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => act("fulfill")}
        className="text-green-700 border-green-200 hover:bg-green-50"
        title="Mark as picked up & paid"
      >
        {loading === "fulfill" ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
        <span className="hidden sm:inline">Fulfilled</span>
      </Button>

      {!isFeatured && (
        <Button
          variant="outline"
          size="sm"
          disabled={!!loading}
          onClick={() => act("extend")}
          className="text-blue-700 border-blue-200 hover:bg-blue-50"
          title="Extend hold by 24 hours"
        >
          {loading === "extend" ? <Loader2 size={12} className="animate-spin" /> : <Clock size={12} />}
          <span className="hidden sm:inline">+24hr</span>
        </Button>
      )}

      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => act("cancel")}
        className="text-red-700 border-red-200 hover:bg-red-50"
        title="Cancel reservation"
      >
        {loading === "cancel" ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
        <span className="hidden sm:inline">Cancel</span>
      </Button>
    </div>
  );
}

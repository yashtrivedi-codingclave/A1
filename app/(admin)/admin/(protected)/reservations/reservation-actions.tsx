"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { useUpdateReservationMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

interface Props {
  reservationId: string;
  status: string;
}

export function ReservationActions({ reservationId, status }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [updateReservation] = useUpdateReservationMutation();
  const [error, setError] = useState<string | null>(null);

  async function act(action: "fulfill" | "cancel") {
    setLoading(action);
    setError(null);
    try {
      await updateReservation({ id: reservationId, action }).unwrap();
      toast.success(action === "fulfill" ? "Reservation fulfilled!" : "Reservation cancelled");
      router.refresh();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not update the reservation.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(null);
    }
  }

  if (status !== "PENDING") return null;

  return (
    <div className="flex flex-col items-end gap-1">
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
      <div className="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => act("fulfill")}
        className="text-[var(--navy-700)] border-[var(--navy-200)] hover:bg-[var(--navy-50)] hover:text-[var(--navy-900)]"
        title="Mark as picked up & paid"
      >
        {loading === "fulfill" ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
        <span className="hidden sm:inline">Fulfilled</span>
      </Button>


      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => act("cancel")}
        className="text-red-700 border-red-200 hover:bg-red-50 hover:text-red-800"
        title="Cancel reservation"
      >
        {loading === "cancel" ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
        <span className="hidden sm:inline">Cancel</span>
      </Button>
      </div>
    </div>
  );
}

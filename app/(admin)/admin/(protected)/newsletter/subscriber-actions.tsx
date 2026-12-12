"use client";
import { useState, useTransition } from "react";
import { Loader2, Trash2, UserCheck, UserMinus } from "lucide-react";
import { toast } from "react-toastify";
import { deleteSubscriber, setSubscriberActive } from "./actions";

export function SubscriberActions({ id, email, active }: { id: string; email: string; active: boolean }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function toggle() {
    startTransition(async () => {
      try {
        await setSubscriberActive(id, !active);
        toast.success(active ? `${email} unsubscribed` : `${email} resubscribed`);
      } catch {
        toast.error("Could not update subscriber");
      }
    });
  }

  function remove() {
    startTransition(async () => {
      try {
        await deleteSubscriber(id);
        toast.success(`${email} deleted`);
      } catch {
        toast.error("Could not delete subscriber");
      } finally {
        setConfirming(false);
      }
    });
  }

  if (confirming) {
    return (
      <div className="flex items-center justify-end gap-1.5 text-xs">
        <span className="font-medium">Delete?</span>
        <button type="button" disabled={pending} onClick={remove} className="rounded bg-[var(--destructive)] px-2 py-1 font-semibold text-white disabled:opacity-60">
          {pending ? <Loader2 size={12} className="animate-spin" aria-hidden /> : "Yes"}
        </button>
        <button type="button" disabled={pending} onClick={() => setConfirming(false)} className="rounded border border-[var(--border)] px-2 py-1 font-semibold hover:bg-[var(--muted)]">
          No
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        disabled={pending}
        onClick={toggle}
        title={active ? "Unsubscribe" : "Resubscribe"}
        aria-label={active ? `Unsubscribe ${email}` : `Resubscribe ${email}`}
        className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-xs font-medium hover:bg-[var(--muted)] disabled:opacity-60"
      >
        {pending ? <Loader2 size={12} className="animate-spin" aria-hidden /> : active ? <UserMinus size={12} aria-hidden /> : <UserCheck size={12} aria-hidden />}
        {active ? "Unsubscribe" : "Resubscribe"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirming(true)}
        title="Delete"
        aria-label={`Delete ${email}`}
        className="rounded border border-[var(--border)] p-1.5 text-[var(--destructive)] hover:bg-red-50 disabled:opacity-60"
      >
        <Trash2 size={13} aria-hidden />
      </button>
    </div>
  );
}

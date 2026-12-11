"use client";
import { useState } from "react";
import { X, Clock, CheckCircle, Phone, Mail, User, MessageSquare, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useReserveProductMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

interface ReserveModalProps {
  productId: string;
  productTitle: string;
  isFeatured: boolean;
  onClose: () => void;
}

type Step = "form" | "success";

export function ReserveModal({ productId, productTitle, isFeatured, onClose }: ReserveModalProps) {
  const [step,    setStep]    = useState<Step>("form");
  const [name,    setName]    = useState("");
  const [email,   setEmail]   = useState("");
  const [phone,   setPhone]   = useState("");
  const [notes,   setNotes]   = useState("");
  const [error,   setError]   = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string>("");
  const [emailSent, setEmailSent] = useState(false);
  const [reserveProduct, { isLoading: loading }] = useReserveProductMutation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let json;
    try {
      json = await reserveProduct({ productId, name, email, phone, notes: notes || undefined }).unwrap();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Something went wrong. Please try again.");
      setError(msg);
      toast.error(msg);
      return;
    }

    if (json.reservation?.expiresAt) {
      const d = new Date(json.reservation.expiresAt);
      setExpiresAt(d.toLocaleString("en-US", {
        weekday: "short", month: "short", day: "numeric",
        hour: "numeric", minute: "2-digit", hour12: true,
      }));
    }
    setEmailSent(json.emailSent === true);
    setStep("success");
    toast.success("Item reserved for 24 hours!");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="font-display font-black text-lg text-[var(--foreground)]">
            {step === "success" ? "Item Reserved!" : "Reserve This Item"}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {step === "success" ? (
          <div className="flex flex-col items-center gap-5 px-5 py-8 text-center">
            <div className="rounded-full bg-[var(--navy-50)] p-4">
              <CheckCircle size={36} className="text-[var(--navy-700)]" />
            </div>
            <div>
              <p className="font-semibold text-[var(--foreground)]">Your item is held for you!</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)] line-clamp-1">{productTitle}</p>
            </div>
            <div className="w-full rounded-xl border border-[var(--red-200)] bg-[var(--red-50)] px-4 py-3 text-sm">
              <p className="flex items-center justify-center gap-2 font-semibold text-[var(--red-700)]">
                <Clock size={15} />
                Pick up by: {expiresAt}
              </p>
              {isFeatured ? (
                <p className="mt-1 text-[var(--red-700)] text-xs">This is a popular item — hold expires strictly at 24 hours.</p>
              ) : (
                <p className="mt-1 text-[var(--red-700)] text-xs">Item is held for 24 hours only — come in before it expires.</p>
              )}
            </div>
            <div className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-3 text-sm text-left space-y-1">
              <p className="font-semibold text-[var(--foreground)]">Store Address</p>
              <p className="text-[var(--muted-foreground)]">2807 Lower Wetumpka Rd, Montgomery, AL 36110</p>
              <p className="text-[var(--muted-foreground)]">📞 (334) 239-7069</p>
            </div>
            {emailSent ? (
              <p className="text-sm text-green-700">A confirmation was sent to {email}.</p>
            ) : (
              <p role="status" className="text-sm text-[var(--muted-foreground)]">Email confirmation is unavailable right now. Please save the pickup deadline shown above.</p>
            )}
            <Button variant="primary" size="md" className="w-full" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-5 py-5">
            <p className="text-sm text-[var(--muted-foreground)] line-clamp-2">
              <span className="font-medium text-[var(--foreground)]">{productTitle}</span> will be held for <span className="font-semibold text-[var(--accent)]">24 hours</span>. Come to the store and pay to complete your purchase.
            </p>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-name">Full Name *</Label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  id="r-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (!/^[a-zA-Z\s]$/.test(e.key) && e.key.length === 1) e.preventDefault(); }}
                  placeholder="John Smith"
                  required
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-phone">Phone Number *</Label>
              <div className="relative">
                <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  id="r-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onKeyDown={(e) => { if (!/^[0-9]$/.test(e.key) && e.key.length === 1) e.preventDefault(); }}
                  placeholder="(334) 000-0000"
                  required
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-email">Email *</Label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input id="r-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" required className="pl-9" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-notes">Notes <span className="text-[var(--muted-foreground)] font-normal">(optional)</span></Label>
              <div className="relative">
                <MessageSquare size={14} className="absolute left-3 top-3 text-[var(--muted-foreground)]" />
                <textarea
                  id="r-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any questions or special requests…"
                  rows={2}
                  className="flex w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white pl-9 pr-4 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] resize-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
              {loading ? <><Loader2 size={15} className="animate-spin" /> Reserving…</> : "Reserve — Pay In Store"}
            </Button>
            <p className="text-center text-xs text-[var(--muted-foreground)]">No payment now · Pay when you pick up · 24-hour hold</p>
          </form>
        )}
      </div>
    </div>
  );
}

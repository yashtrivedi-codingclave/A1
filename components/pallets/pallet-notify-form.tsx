"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bell, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { useNotifyPalletAvailabilityMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ConsentCheckbox } from "@/components/legal/consent-checkbox";

export function PalletNotifyForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifyAvailability, { isLoading: loading }] = useNotifyPalletAvailabilityMutation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!consent) {
      const msg = "Please accept the policies to join the alert list.";
      setError(msg);
      toast.error(msg);
      return;
    }
    try {
      await notifyAvailability({ name, email, phone, consent: true }).unwrap();
      setDone(true);
      toast.success("You're on the pallet alert list!");
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Network error. Please try again.");
      setError(msg);
      toast.error(msg);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle size={40} className="text-green-500" />
        <p className="font-bold text-lg">You&apos;re on the list!</p>
        <p className="text-sm text-[var(--muted-foreground)]">
          We&apos;ll reach out as soon as new pallets are available.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pn-name">Name</Label>
          <Input id="pn-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pn-phone">Phone</Label>
          <Input id="pn-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(334) 555-0100" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pn-email">Email <span className="text-[var(--red-600)]">*</span></Label>
        <Input id="pn-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </div>
      <ConsentCheckbox
        id="pn-consent"
        checked={consent}
        onChange={(e) => setConsent(e.target.checked)}
        purpose="send me pallet availability alerts"
      />
      {error && <p className="text-sm text-[var(--red-600)]">{error}</p>}
      <Button type="submit" variant="primary" disabled={loading}>
        {loading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Bell size={15} aria-hidden />}
        {loading ? "Submitting…" : "Notify Me When Available"}
      </Button>
    </form>
  );
}

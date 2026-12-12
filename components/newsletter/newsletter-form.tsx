"use client";

import { useState } from "react";
import { CheckCircle, Loader2, Mail } from "lucide-react";
import { toast } from "react-toastify";
import { ConsentCheckbox } from "@/components/legal/consent-checkbox";
import { useSubscribeNewsletterMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

/** Footer newsletter signup. Saved to the Subscriber table and listed in Admin → Newsletter. */
export function NewsletterForm({ source = "footer" }: { source?: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [subscribe, { isLoading }] = useSubscribeNewsletterMutation();

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!consent) {
      const message = "Please accept the policies to subscribe.";
      setError(message);
      toast.error(message);
      return;
    }
    try {
      const result = await subscribe({ email, consent: true, source }).unwrap();
      setDone(true);
      setEmail("");
      toast.success(result.alreadySubscribed ? "You're already subscribed." : "Thanks for subscribing!");
    } catch (cause) {
      const message = getApiErrorMessage(cause, "Could not subscribe. Please try again.");
      setError(message);
      toast.error(message);
    }
  }

  if (done) {
    return (
      <div role="status" className="flex items-center gap-3 text-white">
        <CheckCircle size={22} className="shrink-0 text-green-400" aria-hidden />
        <div>
          <p className="font-semibold">You&apos;re subscribed!</p>
          <p className="text-sm text-white/60">We&apos;ll email you about new deals and pallet drops.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-3" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" aria-hidden />
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input
            id="newsletter-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            className="h-11 w-full rounded-lg border border-white/20 bg-white pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isLoading && <Loader2 size={15} className="animate-spin" aria-hidden />}
          {isLoading ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <ConsentCheckbox
        id="newsletter-consent"
        checked={consent}
        onChange={(event) => setConsent(event.target.checked)}
        purpose="email me deals and updates (unsubscribe any time)"
        className="[&_label]:text-white/60 [&_a]:text-white"
      />
      {error && (
        <p role="alert" className="text-xs font-medium text-red-300">
          {error}
        </p>
      )}
    </form>
  );
}

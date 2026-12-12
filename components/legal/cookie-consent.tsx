"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cookie, X } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { onOpenCookieSettings, readConsent, saveConsent, useCookieConsent } from "@/lib/cookie-consent";
import { LEGAL_LINKS } from "@/lib/legal";

const CATEGORIES = [
  {
    key: "necessary",
    title: "Strictly necessary",
    text: "Keep the site working: sign-in sessions, security and remembering your cookie choice. Always on.",
  },
  {
    key: "analytics",
    title: "Analytics",
    text: "Help us understand which pages and products people use (Google Analytics / Tag Manager) so we can improve the site.",
  },
  {
    key: "marketing",
    title: "Marketing",
    text: "Let us measure our ads and show relevant offers (Meta Pixel).",
  },
] as const;

export function CookieConsent() {
  const { ready, consent } = useCookieConsent();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState({ analytics: false, marketing: false });

  useEffect(
    () =>
      onOpenCookieSettings(() => {
        const current = readConsent();
        setChoice({ analytics: current?.analytics ?? false, marketing: current?.marketing ?? false });
        setOpen(true);
      }),
    [],
  );

  function commit(next: { analytics: boolean; marketing: boolean }, message: string) {
    setOpen(false);
    toast.success(message);
    saveConsent(next);
  }

  const showBanner = ready && !consent && !open;

  return (
    <>
      {showBanner && (
        <section
          aria-label="Cookie consent"
          className="fixed inset-x-3 bottom-20 z-[45] rounded-2xl border border-[var(--border)] bg-white p-4 shadow-2xl sm:left-4 sm:right-auto sm:max-w-md lg:bottom-4"
        >
          <div className="flex items-start gap-3">
            <Cookie size={22} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
            <div className="min-w-0">
              <p className="font-display text-base font-black text-[var(--navy-900)]">We value your privacy</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
                We use necessary cookies to run the site. With your permission we also use analytics and marketing cookies. Read our{" "}
                <Link href={LEGAL_LINKS.cookies} className="font-semibold text-[var(--accent)] underline">Cookie Policy</Link> and{" "}
                <Link href={LEGAL_LINKS.privacy} className="font-semibold text-[var(--accent)] underline">Privacy Policy</Link>.
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button size="sm" variant="primary" onClick={() => commit({ analytics: true, marketing: true }, "Cookie preferences saved.")}>
              Accept all
            </Button>
            <Button size="sm" variant="outline" onClick={() => commit({ analytics: false, marketing: false }, "Only necessary cookies will be used.")}>
              Reject non-essential
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="col-span-2"
              onClick={() => {
                setChoice({ analytics: false, marketing: false });
                setOpen(true);
              }}
            >
              Customize
            </Button>
          </div>
        </section>
      )}

      <Modal open={open} onClose={() => setOpen(false)} maxWidthClass="max-w-lg">
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h2 className="font-display text-lg font-black text-[var(--foreground)]">Cookie preferences</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="rounded-lg p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col gap-3 overflow-y-auto px-4 py-4">
          <p className="text-sm text-[var(--muted-foreground)]">
            Choose which cookies you allow. You can change this any time from &quot;Cookie Settings&quot; in the footer. See our{" "}
            <Link href={LEGAL_LINKS.cookies} className="font-semibold text-[var(--accent)] underline" onClick={() => setOpen(false)}>
              Cookie Policy
            </Link>
            .
          </p>
          {CATEGORIES.map((category) => {
            const id = `cookie-${category.key}`;
            const necessary = category.key === "necessary";
            const checked = necessary || choice[category.key];
            return (
              <label key={category.key} htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border)] p-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-[var(--muted)]">
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  disabled={necessary}
                  onChange={(event) => {
                    if (!necessary) setChoice((current) => ({ ...current, [category.key]: event.target.checked }));
                  }}
                  className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
                />
                <span className="text-sm">
                  <strong className="block font-semibold">{category.title}</strong>
                  <span className="text-xs text-[var(--muted-foreground)]">{category.text}</span>
                </span>
              </label>
            );
          })}
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            <Button variant="primary" size="sm" onClick={() => commit(choice, "Cookie preferences saved.")}>
              Save preferences
            </Button>
            <Button variant="outline" size="sm" onClick={() => commit({ analytics: true, marketing: true }, "Cookie preferences saved.")}>
              Accept all
            </Button>
            <Button variant="outline" size="sm" onClick={() => commit({ analytics: false, marketing: false }, "Only necessary cookies will be used.")}>
              Reject non-essential
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

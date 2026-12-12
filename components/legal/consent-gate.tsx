"use client";

import { useCookieConsent, type ConsentCategory } from "@/lib/cookie-consent";

/** Renders children (tracking scripts) only after the visitor allows that cookie category. */
export function ConsentGate({ category, children }: { category: ConsentCategory; children: React.ReactNode }) {
  const { consent } = useCookieConsent();
  if (!consent?.[category]) return null;
  return <>{children}</>;
}

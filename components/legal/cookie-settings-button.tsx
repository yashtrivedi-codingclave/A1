"use client";

import { openCookieSettings } from "@/lib/cookie-consent";

export function CookieSettingsButton({ className, children = "Cookie Settings" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      {children}
    </button>
  );
}

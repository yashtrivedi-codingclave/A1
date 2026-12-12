import { useSyncExternalStore } from "react";

/**
 * Cookie consent state. Stored in a first-party cookie so it survives reloads and
 * is readable by any client component. Bump CONSENT_VERSION to ask everyone again
 * (for example after adding a new tracking tool).
 */
export const CONSENT_COOKIE = "a1_cookie_consent";
export const CONSENT_VERSION = 1;
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180;
const CHANGE_EVENT = "a1:cookie-consent-change";
const OPEN_EVENT = "a1:cookie-settings-open";

export type ConsentCategory = "analytics" | "marketing";

export interface CookieConsent {
  v: number;
  analytics: boolean;
  marketing: boolean;
  ts: number;
}

function readRaw(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  if (!match) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
}

export function parseConsent(raw: string | null): CookieConsent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<CookieConsent>;
    if (value.v !== CONSENT_VERSION) return null;
    return { v: CONSENT_VERSION, analytics: value.analytics === true, marketing: value.marketing === true, ts: Number(value.ts) || 0 };
  } catch {
    return null;
  }
}

export function readConsent(): CookieConsent | null {
  return parseConsent(readRaw());
}

function clearTrackingCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const part of document.cookie.split("; ")) {
    const name = part.split("=")[0];
    if (!/^(_ga|_gid|_gat|_gcl|_fbp|_fbc)/.test(name)) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}`;
    }
  }
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const previous = readConsent();
  const value: CookieConsent = { v: CONSENT_VERSION, analytics: choice.analytics, marketing: choice.marketing, ts: Date.now() };
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;

  const withdrawn = Boolean((previous?.analytics && !choice.analytics) || (previous?.marketing && !choice.marketing));
  if (withdrawn) clearTrackingCookies();
  window.dispatchEvent(new Event(CHANGE_EVENT));
  // Trackers that already loaded keep running until the page is reloaded.
  if (withdrawn) window.location.reload();
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(listener: () => void) {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}

/** `ready` is false during server render / hydration, so nothing flashes before we know the visitor's choice. */
export function useCookieConsent() {
  const raw = useSyncExternalStore<string | null>(subscribe, readRaw, () => null);
  return { ready: raw !== null, consent: parseConsent(raw) };
}

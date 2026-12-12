import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a Decimal (Prisma) or number as USD currency */
export function formatPrice(
  value: { toString(): string } | number | string,
  opts?: { compact?: boolean }
): string {
  const num = typeof value === "number" ? value : Number(value.toString());
  if (opts?.compact && num >= 1000) {
    return `$${(num / 1000).toFixed(1)}k`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/** Calculate savings amount and percentage */
export function calcSavings(
  retail: { toString(): string } | number,
  a1: { toString(): string } | number
): { amount: number; pct: number } {
  const r = typeof retail === "number" ? retail : Number(retail.toString());
  const a = typeof a1 === "number" ? a1 : Number(a1.toString());
  if (!Number.isFinite(r) || !Number.isFinite(a) || r <= 0 || a < 0 || a >= r) {
    return { amount: 0, pct: 0 };
  }
  const amount = Math.round((r - a) * 100) / 100;
  const pct = Math.min(a === 0 ? 100 : 99, Math.round((amount / r) * 100));
  return { amount, pct };
}

/** Slugify a string */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Parse "$1,234.50" → number */
export function parseCurrencyString(val: string): number {
  if (!val) return 0;
  const cleaned = val.replace(/[$,\s]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/** Clamp a number between min and max */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

/** Pluralize a word */
export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

/** Debounce (for client-side use) */
export function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/** Safe JSON parse with fallback */
export function safeJson<T>(val: string, fallback: T): T {
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

/** Truncate text */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + "...";
}

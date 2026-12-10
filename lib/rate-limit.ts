/**
 * Lightweight rate-limiter backed by an in-process Map.
 * Good enough for a single-instance Next.js server or low-traffic Vercel deployments.
 * Each entry stores the timestamp window and hit count.
 */

interface Entry { count: number; resetAt: number }
const store = new Map<string, Entry>();

/** Returns true when the request is allowed, false when the limit is exceeded. */
export function rateLimit(key: string, maxHits: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxHits) return false;

  entry.count++;
  return true;
}

/** Extract the caller's IP from Next.js request headers (works behind proxies). */
export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

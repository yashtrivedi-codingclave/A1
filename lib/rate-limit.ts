import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

interface Entry { count: number; resetAt: number }
const localFallback = new Map<string, Entry>();

function localRateLimit(key: string, maxHits: number, windowMs: number, now: number) {
  const entry = localFallback.get(key);
  if (!entry || entry.resetAt <= now) {
    localFallback.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxHits) return false;
  entry.count += 1;
  return true;
}

/**
 * Shared fixed-window limit stored atomically in the existing Settings table.
 * The process-local fallback keeps the endpoint protected if the database is
 * temporarily unavailable, while the database bucket works across instances.
 */
export async function rateLimit(key: string, maxHits: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const bucketKey = `__rl__:${createHash("sha256").update(key).digest("hex")}`;
  const freshBucket = JSON.stringify({ count: 1, resetAt: now + windowMs });

  try {
    const rows = await prisma.$queryRaw<Array<{ allowed: boolean }>>`
      INSERT INTO "Setting" ("id", "key", "value", "updatedAt")
      VALUES (${randomUUID()}, ${bucketKey}, ${freshBucket}, ${new Date(now)})
      ON CONFLICT ("key") DO UPDATE
      SET "value" = CASE
        WHEN COALESCE(NULLIF("Setting"."value"::jsonb ->> 'resetAt', '')::bigint, 0) <= ${now}
          THEN ${freshBucket}
        ELSE jsonb_build_object(
          'count', COALESCE(NULLIF("Setting"."value"::jsonb ->> 'count', '')::integer, 0) + 1,
          'resetAt', ("Setting"."value"::jsonb ->> 'resetAt')::bigint
        )::text
      END,
      "updatedAt" = ${new Date(now)}
      RETURNING (("value"::jsonb ->> 'count')::integer <= ${maxHits}) AS allowed
    `;
    if (rows[0]) return rows[0].allowed;
  } catch {
    // Preserve a basic per-instance limit during a database outage.
  }

  if (localFallback.size > 10_000) {
    for (const [entryKey, entry] of localFallback) {
      if (entry.resetAt <= now) localFallback.delete(entryKey);
    }
  }
  return localRateLimit(key, maxHits, windowMs, now);
}

/** Extract the caller IP from the forwarding headers set by the hosting proxy. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-vercel-forwarded-for")
    ?? req.headers.get("x-forwarded-for")
    ?? req.headers.get("x-real-ip");
  return forwarded?.split(",")[0]?.trim().slice(0, 128) || "unknown";
}

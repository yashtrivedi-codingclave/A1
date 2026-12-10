import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { expirePendingReservations } from "@/lib/reservations";
import {
  FROM_EMAIL,
  getResend,
  hasResendConfig,
  reservationReminderHtml,
} from "@/lib/email";

export const maxDuration = 60;

function isAuthorized(request: Request, secret: string) {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expectedBytes = Buffer.from(secret);
  const providedBytes = Buffer.from(provided);
  return expectedBytes.length === providedBytes.length && timingSafeEqual(expectedBytes, providedBytes);
}

/** Call from a daily scheduler with Authorization: Bearer $CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron is not configured" }, { status: 503 });
  if (!isAuthorized(request, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasResendConfig()) return NextResponse.json({ error: "Email delivery is not configured" }, { status: 503 });

  const now = new Date();
  const expired = await expirePendingReservations(now).catch(() => 0);
  // Hobby permits this job to run once per day, so catch all active holds due
  // before the next daily run and state the exact expiry time in the email.
  const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const due = await prisma.reservation.findMany({
    where: {
      status: "PENDING",
      expiresAt: { gt: now, lte: windowEnd },
    },
    include: { product: { select: { title: true } } },
    orderBy: { expiresAt: "asc" },
    take: 50,
  });

  let sent = 0;
  let failed = 0;
  for (const reservation of due) {
    const markerKey = `__reservation_reminder__:${reservation.id}`;
    try {
      await prisma.setting.create({ data: { key: markerKey, value: "sending" } });
    } catch {
      // A unique marker means this reservation was already claimed by another run.
      continue;
    }

    try {
      const result = await getResend().emails.send({
        from: FROM_EMAIL,
        to: reservation.email,
        subject: `Reminder: your item is on hold — ${reservation.product.title}`,
        html: reservationReminderHtml({
          name: reservation.name,
          productTitle: reservation.product.title,
          expiresAt: reservation.expiresAt,
          storeAddress: "2807 Lower Wetumpka Rd, Montgomery, AL 36110",
          storePhone: "(334) 239-7069",
        }),
      });
      if (result.error) throw result.error;
      await prisma.setting.update({ where: { key: markerKey }, data: { value: "sent" } });
      sent += 1;
    } catch (error) {
      await prisma.setting.delete({ where: { key: markerKey } }).catch(() => null);
      console.error(`[Resend] Reservation reminder failed for ${reservation.id}:`, error);
      failed += 1;
    }
  }

  return NextResponse.json({ expired, sent, failed, checked: due.length });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { sendPushToAll } from "@/lib/push";
import { getResend, FROM_EMAIL, hasResendConfig, reservationConfirmHtml } from "@/lib/email";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  productId: z.string().min(1),
  name:      z.string().min(2).max(100),
  email:     z.string().email().max(200),
  phone:     z.string().min(7).max(30),
  notes:     z.string().max(500).optional(),
  consent:   z.literal(true),
});

export async function POST(req: Request) {
  // 5 reservations per IP per hour
  if (!(await rateLimit(`reserve:${getClientIp(req)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  if (!req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  const { productId, name, email, phone, notes } = parsed.data;

  const outcome = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: productId, status: "ACTIVE", deletedAt: null },
      select: { id: true, title: true },
    });
    if (!product) return { kind: "unavailable" as const };

    const existing = await tx.reservation.findFirst({
      where: { productId, phone, status: "PENDING", expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (existing) return { kind: "duplicate" as const };

    // Atomic conditional decrement prevents two concurrent requests taking the
    // final unit at the same time.
    const stockClaim = await tx.product.updateMany({
      where: { id: productId, status: "ACTIVE", deletedAt: null, qty: { gt: 0 } },
      data: { qty: { decrement: 1 } },
    });
    if (stockClaim.count === 0) return { kind: "sold-out" as const };

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const reservation = await tx.reservation.create({
      data: { productId, name, email, phone, notes: notes ?? null, expiresAt },
      include: { product: { select: { title: true } } },
    });
    await tx.setting.create({
      data: { key: `__reservation_stock__:${reservation.id}`, value: "1" },
    });
    return { kind: "reserved" as const, reservation, productTitle: product.title, expiresAt };
  });

  if (outcome.kind === "unavailable") {
    return NextResponse.json({ error: "Product not available" }, { status: 404 });
  }
  if (outcome.kind === "duplicate") {
    return NextResponse.json({ error: "You already have an active reservation for this item." }, { status: 409 });
  }
  if (outcome.kind === "sold-out") {
    return NextResponse.json({ error: "This item is out of stock." }, { status: 409 });
  }

  const { reservation, productTitle, expiresAt } = outcome;

  sendPushToAll(
    "New Reservation",
    `${name} reserved "${productTitle}" — expires in 24hr`,
    "/admin/reservations"
  ).catch(() => {});

  // Await the provider call so the serverless invocation stays alive until the
  // delivery request completes. A mail outage must not undo the reservation.
  let emailSent = false;
  if (hasResendConfig()) {
    try {
      const result = await getResend().emails.send({
        from: FROM_EMAIL,
        to: email,
        subject: `Your hold is confirmed: ${productTitle}`,
        html: reservationConfirmHtml({
          name,
          productTitle,
          expiresAt,
          phone,
          storeAddress: "2807 Lower Wetumpka Rd, Montgomery, AL 36110",
          storePhone: "(334) 239-7069",
        }),
      });
      if (result.error) console.error("[Resend] Reservation confirm failed:", result.error);
      else emailSent = true;
    } catch (err) {
      console.error("[Resend] Reservation confirm failed:", err);
    }
  }

  return NextResponse.json({ reservation, emailSent }, { status: 201 });
}

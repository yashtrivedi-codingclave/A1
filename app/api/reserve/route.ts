import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { sendPushToAll } from "@/lib/push";
import { getResend, FROM_EMAIL, reservationConfirmHtml } from "@/lib/email";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  productId: z.string().min(1),
  name:      z.string().min(2).max(100),
  email:     z.string().email().max(200),
  phone:     z.string().min(7).max(30),
  notes:     z.string().max(500).optional(),
});

export async function POST(req: Request) {
  // 5 reservations per IP per hour
  if (!rateLimit(`reserve:${getClientIp(req)}`, 5, 60 * 60 * 1000)) {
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

  // Check product exists and is active
  const product = await prisma.product.findUnique({
    where: { id: productId, status: "ACTIVE", deletedAt: null },
    select: { id: true, title: true, qty: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not available" }, { status: 404 });
  }

  // Block if already has an active reservation by same phone
  const existing = await prisma.reservation.findFirst({
    where: { productId, phone, status: "PENDING", expiresAt: { gt: new Date() } },
  });
  if (existing) {
    return NextResponse.json({ error: "You already have an active reservation for this item." }, { status: 409 });
  }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24hr from now

  const reservation = await prisma.reservation.create({
    data: { productId, name, email, phone, notes: notes ?? null, expiresAt },
    include: { product: { select: { title: true } } },
  });

  sendPushToAll(
    "New Reservation",
    `${name} reserved "${product.title}" — expires in 24hr`,
    "/admin/reservations"
  ).catch(() => {});

  // Confirmation email to customer (fire-and-forget)
  if (process.env.RESEND_API_KEY) {
    getResend().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `Your hold is confirmed: ${product.title}`,
      html: reservationConfirmHtml({
        name,
        productTitle: product.title,
        expiresAt,
        phone,
        storeAddress: "2807 Lower Wetumpka Rd, Montgomery, AL 36110",
        storePhone: "(334) 239-7069",
      }),
    }).catch((err) => console.error("[Resend] Reservation confirm failed:", err));
  }

  return NextResponse.json({ reservation }, { status: 201 });
}

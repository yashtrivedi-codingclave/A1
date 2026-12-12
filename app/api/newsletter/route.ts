import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  consent: z.literal(true),
  source: z.string().trim().max(40).optional(),
});

export async function POST(req: Request) {
  // 5 signups per IP per hour
  if (!(await rateLimit(`newsletter:${getClientIp(req)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email and accept the policies." }, { status: 422 });
  }

  const { email, source } = parsed.data;
  const existing = await prisma.subscriber.findUnique({ where: { email } });

  if (existing && !existing.unsubscribedAt) {
    return NextResponse.json({ ok: true, alreadySubscribed: true });
  }

  if (existing) {
    // Previously unsubscribed: they have opted in again.
    await prisma.subscriber.update({
      where: { email },
      data: { unsubscribedAt: null, consent: true, source: source ?? existing.source },
    });
  } else {
    await prisma.subscriber.create({ data: { email, consent: true, source: source ?? "website" } });
  }

  return NextResponse.json({ ok: true });
}

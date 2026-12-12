import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  name:  z.string().min(2).max(100),
  email: z.string().email().max(200),
  phone: z.string().max(30).optional(),
  consent: z.literal(true),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`pallet-notify:${getClientIp(req)}`, 3, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data." }, { status: 422 });

  const { name, email, phone } = parsed.data;

  // Store as a Lead tagged with pallet interest
  await prisma.lead.create({
    data: {
      type: "PALLET_INQUIRY",
      name,
      email,
      phone: phone ?? null,
      message: "[Pallet notify-me signup]",
    },
  });

  return NextResponse.json({ ok: true });
}

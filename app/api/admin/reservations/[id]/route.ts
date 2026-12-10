import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["fulfill", "cancel", "extend"]),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 422 });

  const now = new Date();

  let data: Record<string, unknown> = {};
  if (parsed.data.action === "fulfill") {
    data = { status: "FULFILLED", fulfilledAt: now };
  } else if (parsed.data.action === "cancel") {
    data = { status: "CANCELLED", cancelledAt: now };
  } else if (parsed.data.action === "extend") {
    // Extend by another 24hr from now
    data = { status: "PENDING", expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) };
  }

  const reservation = await prisma.reservation.update({
    where: { id },
    data,
    include: { product: { select: { title: true, isFeatured: true } } },
  }).catch(() => null);

  if (!reservation) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ reservation });
}

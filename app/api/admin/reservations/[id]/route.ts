import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { expirePendingReservations } from "@/lib/reservations";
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

  await expirePendingReservations().catch(() => null);
  const now = new Date();

  const outcome = await prisma.$transaction(async (tx) => {
    const current = await tx.reservation.findUnique({ where: { id }, select: { id: true, productId: true, status: true } });
    if (!current) return { kind: "missing" as const };
    if (current.status !== "PENDING") return { kind: "not-pending" as const };

    const data = parsed.data.action === "fulfill"
      ? { status: "FULFILLED" as const, fulfilledAt: now }
      : parsed.data.action === "cancel"
        ? { status: "CANCELLED" as const, cancelledAt: now }
        : { status: "PENDING" as const, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) };

    const changed = await tx.reservation.updateMany({
      where: { id, status: "PENDING" },
      data,
    });
    if (changed.count === 0) return { kind: "not-pending" as const };

    const marker = parsed.data.action === "extend"
      ? { count: 0 }
      : await tx.setting.deleteMany({
          where: { key: `__reservation_stock__:${id}` },
        });
    if (parsed.data.action === "cancel" && marker.count > 0) {
      await tx.product.update({
        where: { id: current.productId },
        data: { qty: { increment: 1 } },
      });
    }

    const reservation = await tx.reservation.findUnique({
      where: { id },
      include: { product: { select: { title: true, isFeatured: true } } },
    });
    return { kind: "updated" as const, reservation };
  });

  if (outcome.kind === "missing") return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (outcome.kind === "not-pending") {
    return NextResponse.json({ error: "Only active reservations can be changed." }, { status: 409 });
  }
  return NextResponse.json({ reservation: outcome.reservation });
}

import { prisma } from "@/lib/prisma";

/** Expire a batch of holds and return stock only for reservations created after
 * inventory reservation tracking was introduced. The setting marker keeps this
 * safe for older records and makes repeated calls idempotent. */
export async function expirePendingReservations(now = new Date(), batchSize = 100): Promise<number> {
  const candidates = await prisma.reservation.findMany({
    where: { status: "PENDING", expiresAt: { lt: now } },
    select: { id: true, productId: true },
    orderBy: { expiresAt: "asc" },
    take: batchSize,
  });

  let expired = 0;
  for (const reservation of candidates) {
    const didExpire = await prisma.$transaction(async (tx) => {
      const changed = await tx.reservation.updateMany({
        where: { id: reservation.id, status: "PENDING", expiresAt: { lt: now } },
        data: { status: "EXPIRED" },
      });
      if (changed.count === 0) return false;

      const stockMarker = await tx.setting.deleteMany({
        where: { key: `__reservation_stock__:${reservation.id}` },
      });
      if (stockMarker.count > 0) {
        await tx.product.update({
          where: { id: reservation.productId },
          data: { qty: { increment: 1 } },
        });
      }
      return true;
    });
    if (didExpire) expired += 1;
  }
  return expired;
}

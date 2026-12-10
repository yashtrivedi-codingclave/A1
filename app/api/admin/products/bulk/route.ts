import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { ids, status } = await req.json() as { ids: string[]; status: string };
  if (!ids?.length || !status) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  await prisma.product.updateMany({
    where: { id: { in: ids }, deletedAt: null },
    data: { status: status as "ACTIVE" | "DRAFT" | "SOLD_OUT" | "ARCHIVED" },
  });

  return NextResponse.json({ updated: ids.length });
}

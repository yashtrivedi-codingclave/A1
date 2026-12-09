import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; imgId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { imgId } = await params;
  await prisma.productImage.delete({ where: { id: imgId } }).catch(() => null);
  return NextResponse.json({ ok: true });
}

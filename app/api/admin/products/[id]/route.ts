import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  title:       z.string().min(2).max(300),
  slug:        z.string().min(2).max(300).regex(/^[a-z0-9-]+$/),
  description: z.string().max(5000).optional().nullable(),
  categoryId:  z.string().min(1),
  brand:       z.string().max(100).optional().nullable(),
  condition:   z.string().max(50).optional().nullable(),
  qty:         z.number().int().min(0).default(0),
  retailPrice: z.number().min(0),
  a1Price:     z.number().min(0),
  status:      z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  isFeatured:  z.boolean().default(false),
  isNewArrival:z.boolean().default(false),
  isClearance: z.boolean().default(false),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });

  const product = await prisma.product.update({
    where: { id },
    data: parsed.data,
    include: { images: { orderBy: { sortOrder: "asc" } } },
  }).catch(() => null);

  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.product.update({ where: { id }, data: { deletedAt: new Date() } });
  return NextResponse.json({ ok: true });
}

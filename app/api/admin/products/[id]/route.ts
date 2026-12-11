import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createProductCodeAllocator, normalizeProductCode } from "@/lib/product-code";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

const schema = z.object({
  productCode: z.string().max(64).optional().nullable(),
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

  const { productCode: rawCode, ...rest } = parsed.data;
  let productCode = normalizeProductCode(rawCode);

  if (productCode) {
    const conflict = await prisma.product.findFirst({
      where: { productCode, id: { not: id } },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json({ error: `Product code "${productCode}" is already used by another product.` }, { status: 409 });
    }
  } else {
    const existingCodes = (
      await prisma.product.findMany({ where: { productCode: { not: null } }, select: { productCode: true } })
    ).map((p) => p.productCode);
    productCode = createProductCodeAllocator(existingCodes).next();
  }

  const product = await prisma.product.update({
    where: { id },
    data: { ...rest, productCode },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  }).catch(() => null);

  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const result = await prisma.product.updateMany({
    where: { id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (result.count === 0) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  revalidateTag("products", { expire: 0 });
  revalidateTag("deals", { expire: 0 });
  revalidatePath("/", "page");
  revalidatePath("/shop", "page");
  revalidatePath("/shop/[slug]", "page");
  revalidatePath("/deals", "page");
  revalidatePath("/sitemap.xml");
  return NextResponse.json({ ok: true });
}

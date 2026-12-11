import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { createProductCodeAllocator } from "@/lib/product-code";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id, deletedAt: null },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const baseSlug = `${product.slug}-copy`;
  let slug = baseSlug;
  let i = 1;
  while (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${i++}`;
  }

  const existingCodes = (
    await prisma.product.findMany({ where: { productCode: { not: null } }, select: { productCode: true } })
  ).map((p) => p.productCode);
  const nextCode = createProductCodeAllocator(existingCodes).next();

  const copy = await prisma.product.create({
    data: {
      productCode:  nextCode,
      title:        `${product.title} (Copy)`,
      slug,
      description:  product.description,
      categoryId:   product.categoryId,
      brand:        product.brand,
      condition:    product.condition,
      qty:          product.qty,
      retailPrice:  product.retailPrice,
      a1Price:      product.a1Price,
      status:       "DRAFT",
      isFeatured:   false,
      isNewArrival: product.isNewArrival,
      isClearance:  product.isClearance,
      images: { create: product.images.map((img) => ({ url: img.url, alt: img.alt, sortOrder: img.sortOrder })) },
    },
  });

  return NextResponse.json({ id: copy.id });
}

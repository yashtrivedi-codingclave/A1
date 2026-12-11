import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
import { createProductCodeAllocator, normalizeProductCode } from "@/lib/product-code";
import { z } from "zod";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const q = url.searchParams.get("q")?.trim().slice(0, 120) ?? "";
  const take = 25;
  const skip = (page - 1) * take;
  const where = {
    deletedAt: null,
    ...(q
      ? {
          OR: [
            { productCode: { contains: q, mode: "insensitive" as const } },
            { title: { contains: q, mode: "insensitive" as const } },
            { brand: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { name: true } },
        images: { select: { url: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], take: 1 },
      },
      orderBy: [{ createdAt: "desc" }, { slug: "asc" }],
      take,
      skip,
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json(
    {
      products: rows.map((product) => ({
        id: product.id,
        productCode: product.productCode,
        title: product.title,
        slug: product.slug,
        brand: product.brand,
        imageUrl: product.images[0]?.url ?? null,
        condition: product.condition ?? "GOOD",
        a1Price: Number(product.a1Price),
        status: product.status,
        category: { name: product.category?.name ?? "—" },
      })),
      total,
      page,
      totalPages: Math.ceil(total / take),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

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
  images:      z.array(z.object({
    url: z.string().refine(isCloudinaryImageUrl, "Upload the product image to Cloudinary"),
    alt: z.string().optional().nullable(),
  })).default([]),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });

  const { images, productCode: rawCode, ...rest } = parsed.data;
  const existingCodes = (
    await prisma.product.findMany({ where: { productCode: { not: null } }, select: { productCode: true } })
  ).map((p) => p.productCode);
  const allocator = createProductCodeAllocator(existingCodes);

  let finalCode = normalizeProductCode(rawCode);
  if (finalCode) {
    if (allocator.isTaken(finalCode)) {
      return NextResponse.json({ error: `Product code "${finalCode}" already exists.` }, { status: 409 });
    }
  } else {
    finalCode = allocator.next();
  }

  const product = await prisma.product.create({
    data: {
      ...rest,
      productCode: finalCode,
      images: {
        create: images.map((img, i) => ({ url: img.url, alt: img.alt ?? null, sortOrder: i })),
      },
    },
    include: { images: true },
  });

  return NextResponse.json({ product }, { status: 201 });
}

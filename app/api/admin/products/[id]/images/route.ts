import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
import { z } from "zod";

const addSchema = z.object({
  url: z.string().refine(isCloudinaryImageUrl, "Upload the product image to Cloudinary"),
  alt: z.string().optional().nullable(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 422 });

  const count = await prisma.productImage.count({ where: { productId: id } });
  const image = await prisma.productImage.create({
    data: { productId: id, url: parsed.data.url, alt: parsed.data.alt ?? null, sortOrder: count },
  });

  return NextResponse.json({ image }, { status: 201 });
}

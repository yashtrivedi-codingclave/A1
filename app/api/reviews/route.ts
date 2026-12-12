import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  author:    z.string().min(2).max(100),
  rating:    z.number().int().min(1).max(5),
  body:      z.string().min(10).max(2000),
  productId: z.string().optional(),
  consent:   z.literal(true),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`review:${getClientIp(req)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  if (!req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  // Verify product exists if productId provided
  if (parsed.data.productId) {
    const product = await prisma.product.findFirst({
      where: { id: parsed.data.productId, status: "ACTIVE", deletedAt: null },
      select: { id: true },
    });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
  }

  await prisma.review.create({
    data: {
      author:    parsed.data.author.trim(),
      rating:    parsed.data.rating,
      body:      parsed.data.body.trim(),
      productId: parsed.data.productId ?? null,
      isApproved: false,
    },
  });

  revalidatePath("/admin/reviews");

  return NextResponse.json({ ok: true });
}

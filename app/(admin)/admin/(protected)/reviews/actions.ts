"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath, updateTag } from "next/cache";

function revalidateReviewViews(productId: string | null, slug?: string | null) {
  updateTag("reviews");
  if (productId) updateTag(`reviews:${productId}`);
  revalidatePath("/admin/reviews");
  if (slug) revalidatePath(`/shop/${slug}`);
}

export async function approveReview(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const review = await prisma.review.update({
    where: { id },
    data: { isApproved: true },
    include: { product: { select: { slug: true } } },
  });
  revalidateReviewViews(review.productId, review.product?.slug);
}

export async function unapproveReview(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const review = await prisma.review.update({
    where: { id },
    data: { isApproved: false },
    include: { product: { select: { slug: true } } },
  });
  revalidateReviewViews(review.productId, review.product?.slug);
}

export async function deleteReview(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const review = await prisma.review.findUnique({
    where: { id },
    include: { product: { select: { slug: true } } },
  });
  await prisma.review.delete({ where: { id } });
  revalidateReviewViews(review?.productId ?? null, review?.product?.slug);
}

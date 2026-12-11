"use server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function approveReview(id: string) {
  const review = await prisma.review.update({
    where: { id },
    data: { isApproved: true },
    include: { product: { select: { slug: true } } },
  });
  revalidatePath("/admin/reviews");
  if (review.product?.slug) revalidatePath(`/shop/${review.product.slug}`);
}

export async function deleteReview(id: string) {
  const review = await prisma.review.findUnique({
    where: { id },
    include: { product: { select: { slug: true } } },
  });
  await prisma.review.delete({ where: { id } });
  revalidatePath("/admin/reviews");
  if (review?.product?.slug) revalidatePath(`/shop/${review.product.slug}`);
}

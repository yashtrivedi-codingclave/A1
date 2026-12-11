/**
 * Cached query functions — wrap DB reads with 'use cache' + cacheLife so
 * Next.js can serve pre-rendered shells instantly and reuse results across
 * multiple concurrent requests within the same cache window.
 *
 * Keep server actions using revalidatePath() — cache entries expire naturally.
 */

import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

// ─── Business Hours ───────────────────────────────────────────────────────────

export async function getCachedBusinessHours() {
  "use cache";
  cacheLife("minutes");
  return prisma.businessHours.findMany({ orderBy: { dayOfWeek: "asc" } }).catch(() => []);
}

export async function getCachedHolidayOverrides() {
  "use cache";
  cacheLife("minutes");
  return prisma.holidayOverride.findMany({ orderBy: { date: "asc" } }).catch(() => []);
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function getCachedCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return prisma.category
    .findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 8 })
    .catch(() => []);
}

// ─── Products ─────────────────────────────────────────────────────────────────

function serializeProductPrices<T extends { a1Price: { toString(): string }; retailPrice: { toString(): string } }>(
  product: T,
) {
  return {
    ...product,
    a1Price: product.a1Price.toString(),
    retailPrice: product.retailPrice.toString(),
  };
}

export async function getCachedNewArrivals() {
  "use cache";
  cacheLife("minutes");
  return prisma.product
    .findMany({
      where: { status: "ACTIVE", isNewArrival: true, deletedAt: null },
      select: {
        id: true, slug: true, title: true, brand: true,
        condition: true, qty: true, a1Price: true, retailPrice: true,
        isNewArrival: true, isClearance: true,
        images: { select: { url: true, alt: true }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    })
    .then((products) => products.map(serializeProductPrices))
    .catch(() => []);
}

export async function getCachedProduct(slug: string) {
  "use cache";
  cacheLife("minutes");
  return prisma.product.findUnique({
    where: { slug, status: "ACTIVE", deletedAt: null },
    include: {
      category: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" } },
      pallet: { select: { palletId: true } },
    },
  }).then((product) => product && serializeProductPrices(product)).catch(() => null);
}

export async function getCachedRelatedProducts(categoryId: string | null, excludeId: string) {
  "use cache";
  cacheLife("minutes");
  if (!categoryId) return [];
  return prisma.product
    .findMany({
      where: { categoryId, id: { not: excludeId }, status: "ACTIVE", deletedAt: null },
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
      take: 4,
      orderBy: { createdAt: "desc" },
    })
    .then((products) => products.map(serializeProductPrices))
    .catch(() => []);
}

// ─── Deals ────────────────────────────────────────────────────────────────────

export async function getCachedDeals() {
  "use cache";
  cacheLife("minutes");
  return prisma.deal
    .findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 3 })
    .catch(() => []);
}

export async function getCachedClearanceProducts() {
  "use cache";
  cacheLife("minutes");
  return prisma.product
    .findMany({
      where: { status: "ACTIVE", isClearance: true, deletedAt: null },
      select: {
        id: true, slug: true, title: true, brand: true,
        condition: true, qty: true, a1Price: true, retailPrice: true,
        isNewArrival: true, isClearance: true,
        images: { select: { url: true, alt: true }, take: 1 },
      },
      orderBy: { a1Price: "asc" },
      take: 8,
    })
    .then((products) => products.map(serializeProductPrices))
    .catch(() => []);
}

// ─── Pallets ──────────────────────────────────────────────────────────────────

export async function getCachedAvailablePallets(take = 3) {
  "use cache";
  cacheLife("minutes");
  return prisma.pallet
    .findMany({ where: { status: "AVAILABLE" }, orderBy: { createdAt: "desc" }, take })
    .catch(() => []);
}

// ─── FAQs ─────────────────────────────────────────────────────────────────────

export async function getCachedFaqs() {
  "use cache";
  cacheLife("hours");
  return prisma.fAQ
    .findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } })
    .catch(() => []);
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function getCachedSetting(key: string) {
  "use cache";
  cacheLife("hours");
  return prisma.setting.findUnique({ where: { key } }).catch(() => null);
}

// ─── Reviews / stats ──────────────────────────────────────────────────────────

export async function getCachedProductReviews(productId: string) {
  "use cache";
  cacheLife("minutes");
  return prisma.review
    .findMany({
      where: { productId, isApproved: true },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);
}

export async function getCachedStoreReviews() {
  "use cache";
  cacheLife("hours");
  return prisma.review
    .findMany({ where: { isApproved: true }, orderBy: { createdAt: "desc" }, take: 6 })
    .catch(() => []);
}

export async function getCachedReviewStats() {
  "use cache";
  cacheLife("hours");
  const reviews = await prisma.review
    .findMany({ where: { isApproved: true }, select: { rating: true }, take: 200 })
    .catch(() => []);
  const avg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;
  return { count: reviews.length, avg: Math.round(avg * 10) / 10 };
}

export async function getCachedProductCount() {
  "use cache";
  cacheLife("minutes");
  return prisma.product.count({ where: { status: "ACTIVE", deletedAt: null } }).catch(() => 0);
}

// ─── Pages (policies etc.) ───────────────────────────────────────────────────

export async function getCachedPage(slug: string) {
  "use cache";
  cacheLife("days");
  return prisma.page.findUnique({ where: { slug } }).catch(() => null);
}

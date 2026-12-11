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
  cacheTag("products");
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
  cacheTag("products");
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
  cacheTag("products");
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
  cacheTag("deals");
  return prisma.deal
    .findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 3 })
    .catch(() => []);
}

export async function getCachedActiveDealsWithProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("deals", "products");
  const now = new Date();
  const rows = await prisma.deal
    .findMany({
      where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        bannerText: true,
        endsAt: true,
        products: {
          select: {
            id: true,
            dealPrice: true,
            product: {
              select: {
                id: true,
                slug: true,
                title: true,
                brand: true,
                condition: true,
                qty: true,
                a1Price: true,
                retailPrice: true,
                isNewArrival: true,
                isClearance: true,
                status: true,
                deletedAt: true,
                images: { select: { url: true, alt: true }, take: 1 },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);

  return rows.map((deal) => ({
    ...deal,
    products: deal.products.map((dp) => ({
      ...dp,
      dealPrice: dp.dealPrice != null ? Number(dp.dealPrice) : null,
      product: serializeProductPrices(dp.product),
    })),
  }));
}

export async function getCachedClearanceProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("deals", "products");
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
  cacheTag("pallets");
  const rows = await prisma.pallet
    .findMany({ where: { status: "AVAILABLE" }, orderBy: { createdAt: "desc" }, take })
    .catch(() => []);
  return rows.map((p) => ({
    ...p,
    totalRetail: Number(p.totalRetail),
    a1Price: Number(p.a1Price),
  }));
}

export async function getCachedPublicPallets() {
  "use cache";
  cacheLife("minutes");
  cacheTag("pallets");
  const rows = await prisma.pallet
    .findMany({
      where: { status: { in: ["AVAILABLE", "RESERVED"] } },
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);
  return rows.map((p) => ({
    ...p,
    totalRetail: Number(p.totalRetail),
    a1Price: Number(p.a1Price),
  }));
}

// ─── FAQs ─────────────────────────────────────────────────────────────────────

export async function getCachedFaqs() {
  "use cache";
  cacheLife("hours");
  cacheTag("faqs");
  return prisma.fAQ
    .findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    })
    .catch(() => []);
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function getCachedSetting(key: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("site-settings");
  return prisma.setting.findUnique({ where: { key } }).catch(() => null);
}

export async function getCachedSiteShellSettings() {
  "use cache";
  cacheLife("hours");
  cacheTag("site-settings");
  const rows = await prisma.setting
    .findMany({
      where: {
        key: {
          in: [
            "phone", "address", "email", "announcementBar", "logoUrl",
            "socialFacebook", "socialInstagram", "socialYouTube", "socialTikTok",
          ],
        },
      },
    })
    .catch(() => []);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

// ─── Shop Catalog ─────────────────────────────────────────────────────────────

type ShopProductQueryResult = Awaited<
  ReturnType<typeof prisma.product.findMany<{ include: { images: { take: 1 } } }>>
>[number];
type SerializedShopProduct = Omit<ShopProductQueryResult, "a1Price" | "retailPrice"> & {
  a1Price: string;
  retailPrice: string;
};

export async function getCachedShopCatalog({
  category,
  sort,
  pageNum,
  take,
}: {
  category?: string;
  sort: string;
  pageNum: number;
  take: number;
}): Promise<{ products: SerializedShopProduct[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const skip = (pageNum - 1) * take;
  const baseWhere = {
    status: "ACTIVE" as const,
    deletedAt: null,
    ...(category ? { category: { slug: category } } : {}),
  };

  if (sort === "savings") {
    const [candidates, total] = await Promise.all([
      prisma.product
        .findMany({
          where: baseWhere,
          select: {
            id: true,
            slug: true,
            retailPrice: true,
            a1Price: true,
            isClearance: true,
            createdAt: true,
          },
        })
        .catch(() => []),
      prisma.product.count({ where: baseWhere }).catch(() => 0),
    ]);

    const sortedIds = candidates
      .slice()
      .sort((a, b) => {
        const pct = (p: (typeof candidates)[number]) => {
          const r = Number(p.retailPrice);
          return r > 0 ? (r - Number(p.a1Price)) / r : -1;
        };
        return pct(b) - pct(a)
          || Number(b.isClearance) - Number(a.isClearance)
          || b.createdAt.getTime() - a.createdAt.getTime()
          || a.slug.localeCompare(b.slug);
      })
      .slice(skip, skip + take)
      .map((p) => p.id);

    if (sortedIds.length === 0) return { products: [], total };

    const rows = await prisma.product
      .findMany({
        where: { id: { in: sortedIds } },
        include: { images: { take: 1 } },
      })
      .catch((): ShopProductQueryResult[] => []);

    const byId = new Map<string, SerializedShopProduct>(
      rows.map((r) => [r.id, serializeProductPrices(r)])
    );
    const products = sortedIds.flatMap((id) => {
      const item = byId.get(id);
      return item ? [item] : [];
    });
    return { products, total };
  }

  const orderBy =
    sort === "price-asc" ? { a1Price: "asc" as const } :
    sort === "price-desc" ? { a1Price: "desc" as const } :
    { createdAt: "desc" as const };

  const [rows, total] = await Promise.all([
    prisma.product
      .findMany({
        where: baseWhere,
        include: { images: { take: 1 } },
        orderBy: [orderBy, { slug: "asc" }],
        take,
        skip,
      })
      .catch((): ShopProductQueryResult[] => []),
    prisma.product.count({ where: baseWhere }).catch(() => 0),
  ]);

  return { products: rows.map((r) => serializeProductPrices(r)), total };
}

// ─── Reviews / stats ──────────────────────────────────────────────────────────

export async function getCachedProductReviews(productId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("reviews");
  cacheTag(`reviews:${productId}`);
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
  cacheTag("reviews");
  return prisma.review
    .findMany({ where: { isApproved: true }, orderBy: { createdAt: "desc" }, take: 6 })
    .catch(() => []);
}

export async function getCachedReviewStats() {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews");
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
  cacheTag("products");
  return prisma.product.count({ where: { status: "ACTIVE", deletedAt: null } }).catch(() => 0);
}

// ─── Pages (policies etc.) ───────────────────────────────────────────────────

export async function getCachedPage(slug: string) {
  "use cache";
  cacheLife("days");
  return prisma.page.findUnique({ where: { slug } }).catch(() => null);
}

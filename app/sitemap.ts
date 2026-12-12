import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/seo";
import { STATIC_PAGES } from "@/lib/sitemap-pages";
import { cloudinarySrcOrNull } from "@/lib/storefront-images";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    prisma.product
      .findMany({
        where: { status: "ACTIVE", deletedAt: null },
        select: { slug: true, updatedAt: true, images: { select: { url: true }, take: 3, orderBy: { sortOrder: "asc" } } },
        orderBy: { updatedAt: "desc" },
        take: 45_000, // sitemap protocol limit is 50,000 URLs per file
      })
      .catch(() => []),
    prisma.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }).catch(() => []),
  ]);

  const now = new Date();
  const staticPages = STATIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: now,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  const categoryPages = categories.map((category) => ({
    url: absoluteUrl(`/shop?category=${category.slug}`),
    lastModified: category.updatedAt,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  const productPages = products.map((product) => {
    const images = product.images.map((image) => cloudinarySrcOrNull(image.url)).filter((url): url is string => Boolean(url));
    return {
      url: absoluteUrl(`/shop/${product.slug}`),
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      ...(images.length ? { images } : {}),
    };
  });

  return [...staticPages, ...categoryPages, ...productPages];
}

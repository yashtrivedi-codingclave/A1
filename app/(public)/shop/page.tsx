import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/product-card";
import { CategoryTile } from "@/components/product/category-tile";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import type { ProductCardData } from "@/components/product/product-card";

export const instant = false;

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse all products at A1 Liquidation & Bargain Outlet.",
};

interface ShopPageProps {
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>;
}

const SORT_OPTIONS = [
  { value: "newest",     label: "Newest First" },
  { value: "price-asc",  label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "savings",    label: "Biggest Savings" },
];

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const { category, sort = "newest", page = "1" } = await searchParams;
  const pageNum = Math.max(1, Number(page));
  const take = 24;
  const skip = (pageNum - 1) * take;

  const orderBy =
    sort === "price-asc"  ? { a1Price: "asc" as const } :
    sort === "price-desc" ? { a1Price: "desc" as const } :
    sort === "savings"    ? { retailPrice: "desc" as const } :
    { createdAt: "desc" as const };

  const [categories, products, total] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }).catch(() => []),
    prisma.product.findMany({
      where: {
        status: "ACTIVE",
        deletedAt: null,
        ...(category ? { category: { slug: category } } : {}),
      },
      include: { images: { take: 1 } },
      orderBy,
      take,
      skip,
    }).catch(() => []),
    prisma.product.count({
      where: {
        status: "ACTIVE",
        deletedAt: null,
        ...(category ? { category: { slug: category } } : {}),
      },
    }).catch(() => 0),
  ]);

  const totalPages = Math.ceil(total / take);
  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Browse"
            title={activeCategory ? activeCategory.name : "All Products"}
            align="left"
            className="text-white [--foreground:white] [--muted-foreground:rgba(255,255,255,0.6)]"
          />
          {total > 0 && (
            <p className="mt-2 text-white/60 text-sm">{total} items available</p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        {/* Category filter chips */}
        {categories.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            <Link href="/shop">
              <Badge
                variant={!category ? "navy" : "outline"}
                size="lg"
                className="cursor-pointer hover:opacity-80"
              >
                All
              </Badge>
            </Link>
            {categories.map((cat) => (
              <Link key={cat.id} href={`/shop?category=${cat.slug}${sort !== "newest" ? `&sort=${sort}` : ""}`}>
                <Badge
                  variant={category === cat.slug ? "navy" : "outline"}
                  size="lg"
                  className="cursor-pointer hover:opacity-80"
                >
                  {cat.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}

        {/* Sort bar */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-[var(--muted-foreground)]">
            {total} products
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--muted-foreground)] hidden sm:inline">Sort:</span>
            <div className="flex flex-wrap gap-1">
              {SORT_OPTIONS.map((opt) => (
                <Link
                  key={opt.value}
                  href={`/shop?${category ? `category=${category}&` : ""}sort=${opt.value}`}
                >
                  <Badge
                    variant={sort === opt.value ? "navy" : "outline"}
                    size="sm"
                    className="cursor-pointer hover:opacity-80"
                  >
                    {opt.label}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Products grid */}
        {products.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-[var(--muted-foreground)] text-lg">No products found.</p>
            <p className="text-sm text-[var(--muted-foreground)] mt-2">Check back soon — inventory changes daily!</p>
            <Button variant="primary" size="md" className="mt-6" asChild>
              <Link href="/shop">View All Products</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p as unknown as ProductCardData} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            {pageNum > 1 && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/shop?${category ? `category=${category}&` : ""}sort=${sort}&page=${pageNum - 1}`}>
                  Previous
                </Link>
              </Button>
            )}
            <span className="text-sm text-[var(--muted-foreground)]">
              Page {pageNum} of {totalPages}
            </span>
            {pageNum < totalPages && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/shop?${category ? `category=${category}&` : ""}sort=${sort}&page=${pageNum + 1}`}>
                  Next
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

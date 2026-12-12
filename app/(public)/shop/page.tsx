import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/product-card";
import { CategoryTile } from "@/components/product/category-tile";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { X } from "lucide-react";
import { ShopSearch } from "@/components/shop/shop-search";
import { getCachedCategories, getCachedShopCatalog } from "@/lib/cached";
import type { ProductCardData } from "@/components/product/product-card";

export async function generateMetadata({ searchParams }: ShopPageProps): Promise<Metadata> {
  const { category, sort, q } = await searchParams;
  const activeCategory = category
    ? await prisma.category.findFirst({ where: { slug: category, isActive: true }, select: { name: true, slug: true } }).catch(() => null)
    : null;
  // Category pages are real landing pages and stay indexable; sorted/search/unknown-category URLs are duplicates.
  const isDuplicateView = Boolean((sort && sort !== "newest") || q?.trim() || (category && !activeCategory));
  const canonical = activeCategory ? `/shop?category=${activeCategory.slug}` : "/shop";
  const title = activeCategory ? `${activeCategory.name} Deals in Montgomery, AL` : "Shop Liquidation & Bargain Deals";
  const description = activeCategory
    ? `Shop ${activeCategory.name.toLowerCase()} at A1 Liquidation & Bargain Outlet in Montgomery, AL. Compare retail price vs. our price, reserve online and pay in store.`
    : "Browse overstock, open-box and clearance products at A1 Liquidation & Bargain Outlet in Montgomery, AL. See retail price vs. our price, reserve online and pay in store.";
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical },
    robots: isDuplicateView ? { index: false, follow: true } : undefined,
  };
}

interface ShopPageProps {
  searchParams: Promise<{ category?: string; sort?: string; page?: string; q?: string }>;
}

const SORT_OPTIONS = [
  { value: "newest",     label: "Newest First" },
  { value: "price-asc",  label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "savings",    label: "Biggest Savings" },
];

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const { category, sort = "newest", page = "1", q } = await searchParams;
  const search = q?.trim() ?? "";
  const pageNum = Math.max(1, Number(page));
  const take = 24;
  const skip = (pageNum - 1) * take;

  const orderBy =
    sort === "price-asc"  ? { a1Price: "asc" as const } :
    sort === "price-desc" ? { a1Price: "desc" as const } :
    { createdAt: "desc" as const };

  const searchFilter = search
    ? {
        OR: [
          { title:       { contains: search, mode: "insensitive" as const } },
          { brand:       { contains: search, mode: "insensitive" as const } },
          { description: { contains: search, mode: "insensitive" as const } },
          { subcategory: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};

  const baseWhere = {
    status: "ACTIVE" as const,
    deletedAt: null,
    ...(category ? { category: { slug: category } } : {}),
    ...searchFilter,
  };

  const [categories, catalog] = await Promise.all([
    getCachedCategories(),
    !search
      ? getCachedShopCatalog({ category, sort, pageNum, take })
      : (async () => {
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
              .catch(() => []);
            const byId = new Map(rows.map((r) => [r.id, r]));
            const products = sortedIds.flatMap((id) => {
              const item = byId.get(id);
              return item ? [item] : [];
            });
            return { products, total };
          }

          const [products, total] = await Promise.all([
            prisma.product
              .findMany({
                where: baseWhere,
                include: { images: { take: 1 } },
                orderBy: [orderBy, { slug: "asc" }],
                take,
                skip,
              })
              .catch(() => []),
            prisma.product.count({ where: baseWhere }).catch(() => 0),
          ]);
          return { products, total };
        })(),
  ]);

  const { products, total } = catalog;

  const totalPages = Math.ceil(total / take);
  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow={search ? "Search Results" : "Browse"}
            title={
              search
                ? `"${search}"`
                : activeCategory
                  ? activeCategory.name
                  : "All Products"
            }
            align="left"
            className="text-white [--foreground:white] [--muted-foreground:rgba(255,255,255,0.6)]"
          />
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <Suspense>
              <ShopSearch initialQ={search} />
            </Suspense>
            <p className="text-white/60 text-sm shrink-0">
              {total > 0 ? `${total} ${search ? "result" : "item"}${total !== 1 ? "s" : ""}` : "No results"}
            </p>
            {search && (
              <Link
                href={`/shop${category ? `?category=${category}` : ""}`}
                className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white bg-white/10 hover:bg-white/20 px-2 py-1 rounded-full transition-colors shrink-0"
              >
                <X size={11} /> Clear search
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        {/* Category filter chips — horizontal scroll on mobile */}
        {categories.length > 0 && (
          <div className="mb-6 -mx-4 sm:mx-0">
            <div className="flex gap-2 overflow-x-auto px-4 sm:px-0 sm:flex-wrap pb-1 scrollbar-none">
            <Link href={search ? `/shop?q=${encodeURIComponent(search)}` : "/shop"} className="shrink-0">
              <Badge variant={!category ? "navy" : "outline"} size="lg" className="cursor-pointer hover:opacity-80 whitespace-nowrap">All</Badge>
            </Link>
            {categories.map((cat) => {
              const p = new URLSearchParams({ category: cat.slug });
              if (sort !== "newest") p.set("sort", sort);
              if (search) p.set("q", search);
              return (
                <Link key={cat.id} href={`/shop?${p.toString()}`} className="shrink-0">
                  <Badge variant={category === cat.slug ? "navy" : "outline"} size="lg" className="cursor-pointer hover:opacity-80 whitespace-nowrap">
                    {cat.name}
                  </Badge>
                </Link>
              );
            })}
            </div>
          </div>
        )}

        {/* Sort bar */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="text-sm text-[var(--muted-foreground)]">
            {total} product{total !== 1 ? "s" : ""}
          </p>
          <div className="-mx-4 sm:mx-0">
            <div className="flex gap-1 overflow-x-auto px-4 sm:px-0 pb-1 scrollbar-none">
              <span className="text-xs text-[var(--muted-foreground)] shrink-0 self-center pr-1 hidden sm:inline">Sort:</span>
              {SORT_OPTIONS.map((opt) => {
                const params = new URLSearchParams();
                if (category) params.set("category", category);
                if (search) params.set("q", search);
                params.set("sort", opt.value);
                return (
                  <Link key={opt.value} href={`/shop?${params.toString()}`} className="shrink-0">
                    <Badge variant={sort === opt.value ? "navy" : "outline"} size="sm" className="cursor-pointer hover:opacity-80 whitespace-nowrap">
                      {opt.label}
                    </Badge>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Products grid */}
        {products.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-[var(--muted-foreground)] text-lg">No products found.</p>
            <p className="text-sm text-[var(--muted-foreground)] mt-2">Check back soon — new inventory arrives every week from Home Depot, Costco, Target & Amazon and many more!</p>
            <Button variant="primary" size="md" className="mt-6" asChild>
              <Link href="/shop">View All Products</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
            {products.map((p, index) => (
              <ProductCard key={p.id} product={p as unknown as ProductCardData} imagePriority={index < 4} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            {pageNum > 1 && (
              <Button variant="outline" size="sm" asChild>
                <Link href={(() => { const p = new URLSearchParams({ sort, page: String(pageNum - 1) }); if (category) p.set("category", category); if (search) p.set("q", search); return `/shop?${p}`; })()}>
                  Previous
                </Link>
              </Button>
            )}
            <span className="text-sm text-[var(--muted-foreground)]">
              Page {pageNum} of {totalPages}
            </span>
            {pageNum < totalPages && (
              <Button variant="outline" size="sm" asChild>
                <Link href={(() => { const p = new URLSearchParams({ sort, page: String(pageNum + 1) }); if (category) p.set("category", category); if (search) p.set("q", search); return `/shop?${p}`; })()}>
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

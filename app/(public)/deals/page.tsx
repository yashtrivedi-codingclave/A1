import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Tag } from "lucide-react";
import type { ProductCardData } from "@/components/product/product-card";

export const instant = false;

export const metadata: Metadata = {
  title: "Deals",
  description: "Current deals and specials at A1 Liquidation & Bargain Outlet.",
};

export default async function DealsPage() {
  const [deals, clearance] = await Promise.all([
    prisma.deal
      .findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" } })
      .catch(() => []),
    prisma.product
      .findMany({
        where: { status: "ACTIVE", isClearance: true, deletedAt: null },
        include: { images: { take: 1 } },
        orderBy: { a1Price: "asc" },
        take: 12,
      })
      .catch(() => []),
  ]);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--accent)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
            <Tag size={12} aria-hidden /> Limited Time
          </span>
          <h1 className="mt-4 font-display text-4xl font-black text-white sm:text-5xl">
            Deals &amp; Specials
          </h1>
          <p className="mt-3 text-white/80 text-lg">
            Prices change daily — come early for the best selection!
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        {/* Featured deals */}
        {deals.length > 0 && (
          <section className="mb-14" aria-label="Featured deals">
            <SectionHeading eyebrow="This Week" title="Featured Deals" align="left" className="mb-6" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {deals.map((deal) => (
                <div
                  key={deal.id}
                  className="rounded-[var(--radius-lg)] border-2 border-[var(--yellow-400)] bg-[var(--card)] p-5"
                >
                  <span className="inline-block rounded bg-[var(--yellow-400)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[var(--navy-900)]">
                    {deal.type}
                  </span>
                  <h3 className="mt-2 font-display font-bold text-xl">{deal.title}</h3>
                  {deal.description && (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">{deal.description}</p>
                  )}
                  {deal.bannerText && (
                    <p className="mt-3 font-black text-2xl text-[var(--accent)]">
                      {deal.bannerText}
                    </p>
                  )}
                  {deal.endsAt && (
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                      Valid until {new Date(deal.endsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Clearance products */}
        {clearance.length > 0 ? (
          <section aria-label="Clearance items">
            <SectionHeading eyebrow="Clearance" title="Clearance Items" align="left" className="mb-6" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {clearance.map((p) => (
                <ProductCard key={p.id} product={p as unknown as ProductCardData} />
              ))}
            </div>
          </section>
        ) : (
          <div className="py-20 text-center">
            <p className="text-[var(--muted-foreground)] text-lg">
              No clearance items listed right now.
            </p>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              New deals arrive daily — visit the store or check back soon!
            </p>
            <Button variant="primary" size="md" className="mt-6" asChild>
              <Link href="/shop">Browse All Products</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

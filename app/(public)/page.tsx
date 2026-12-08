import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Clock, ArrowRight, Package, Star, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreStatus } from "@/lib/hours";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/sections/section-heading";
import { ProductCard } from "@/components/product/product-card";
import { CategoryTile } from "@/components/product/category-tile";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/components/product/product-card";

export const instant = false;

export const metadata: Metadata = {
  title: "A1 Liquidation & Bargain Outlet | Montgomery, AL",
  description:
    "Shop More. Spend Less. Save Plenty. Big savings on household goods, electronics, clothing and more in Montgomery, AL.",
};

export default async function HomePage() {
  const [categories, newArrivals, activeDeals, openPallets, hoursRows] =
    await Promise.all([
      prisma.category
        .findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 8 })
        .catch(() => []),
      prisma.product
        .findMany({
          where: { status: "ACTIVE", isNewArrival: true, deletedAt: null },
          include: { images: { take: 1 } },
          orderBy: { createdAt: "desc" },
          take: 8,
        })
        .catch(() => []),
      prisma.deal
        .findMany({
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          take: 3,
        })
        .catch(() => []),
      prisma.pallet
        .findMany({
          where: { status: "AVAILABLE" },
          orderBy: { createdAt: "desc" },
          take: 3,
        })
        .catch(() => []),
      prisma.businessHours
        .findMany({ orderBy: { dayOfWeek: "asc" } })
        .catch(() => []),
    ]);
  const storeStatus = getStoreStatus(hoursRows);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[var(--navy-900)] py-20 sm:py-28 md:py-36">
        {/* Background pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-5"
          aria-hidden
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, white 0, white 1px, transparent 0, transparent 50%)",
            backgroundSize: "20px 20px",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            {/* Eyebrow */}
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
              Now Open in Montgomery, AL
            </span>

            {/* Headline */}
            <h1 className="mt-6 font-display text-4xl font-black leading-[1.1] text-white sm:text-5xl md:text-6xl lg:text-7xl">
              Shop More.
              <br />
              <span className="text-[var(--red-400)]">Spend Less.</span>
              <br />
              Save Plenty.
            </h1>

            <p className="mt-5 max-w-xl text-lg text-white/70 leading-relaxed">
              Big savings on household goods, electronics, clothing and more.
              Fresh inventory daily from major retailers.
            </p>

            {/* Store status pill */}
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm text-white/80">
              <span
                className={cn(
                  "inline-block h-2.5 w-2.5 rounded-full",
                  storeStatus.open ? "bg-green-400" : "bg-red-400"
                )}
                aria-hidden
              />
              {storeStatus.open ? (
                <span>
                  <strong className="text-white">Open now</strong>
                  {` · Closes ${storeStatus.closesAt}`}
                </span>
              ) : (
                <span>
                  <strong className="text-white">Currently closed</strong>
                  {storeStatus.nextOpen && ` · Opens ${storeStatus.nextOpen}`}
                </span>
              )}
            </div>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap gap-4">
              <Button variant="primary" size="lg" asChild>
                <Link href="/shop">
                  Shop Now <ArrowRight size={18} aria-hidden />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-white/40 text-white hover:bg-white/10 hover:text-white"
                asChild
              >
                <Link href="/pallets">View Pallets</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Info strip ───────────────────────────────────────────────────── */}
      <section className="bg-[var(--accent)]" aria-label="Store highlights">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <ul className="grid grid-cols-2 divide-x divide-white/20 sm:grid-cols-4">
            {[
              { icon: Package, text: "New Inventory Daily" },
              { icon: Star,    text: "Major Retailer Stock" },
              { icon: Truck,   text: "Pallet Sales Available" },
              { icon: MapPin,  text: "Montgomery, AL" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center justify-center gap-2 py-3 px-2 text-white">
                <Icon size={16} className="shrink-0" aria-hidden />
                <span className="text-xs font-semibold sm:text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Categories ───────────────────────────────────────────────────── */}
      {categories.length > 0 && (
        <section className="py-14 md:py-20" aria-label="Shop by category">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="Browse"
              title="Shop by Category"
              subtitle="From home essentials to electronics — something for everyone."
              className="mb-8"
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
              {categories.map((cat) => (
                <CategoryTile
                  key={cat.id}
                  category={{
                    name: cat.name,
                    slug: cat.slug,
                    icon: cat.icon ?? undefined,
                  }}
                />
              ))}
            </div>
            <div className="mt-8 text-center">
              <Button variant="outline" size="md" asChild>
                <Link href="/shop">View All Products</Link>
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* ── New arrivals ─────────────────────────────────────────────────── */}
      {newArrivals.length > 0 && (
        <section className="bg-[var(--muted)] py-14 md:py-20" aria-label="New arrivals">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading
                eyebrow="Just In"
                title="New Arrivals"
                align="left"
              />
              <Link
                href="/shop?sort=newest"
                className="shrink-0 text-sm font-semibold text-[var(--accent)] hover:underline flex items-center gap-1"
              >
                See all new items <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
              {newArrivals.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p as unknown as ProductCardData}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Pallet callout ───────────────────────────────────────────────── */}
      {openPallets.length > 0 && (
        <section className="bg-[var(--navy-900)] py-14 md:py-20" aria-label="Pallet sales">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
            <SectionHeading
              eyebrow="Wholesale"
              title="Pallet Sales"
              subtitle="Buy in bulk and save even more. Full manifests available on request."
              className="text-white [--foreground:white] [--muted-foreground:rgba(255,255,255,0.6)]"
            />
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {openPallets.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[var(--radius)] border border-white/10 bg-white/5 p-5 text-left"
                >
                  <span className="text-xs font-bold uppercase tracking-widest text-white/50">
                    {p.palletId}
                  </span>
                  <h3 className="mt-1 font-bold text-white">{p.title}</h3>
                  <p className="mt-1 text-sm text-white/60">
                    {p.unitCount} units
                    {p.a1Price != null && ` · A1 price available`}
                  </p>
                  <SavingsBadge
                    retail={p.totalRetail ?? 0}
                    a1={p.a1Price ?? 0}
                    className="mt-3"
                  />
                </div>
              ))}
            </div>
            <Button variant="primary" size="lg" className="mt-8" asChild>
              <Link href="/pallets">View All Pallets</Link>
            </Button>
          </div>
        </section>
      )}

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section className="py-14 md:py-20" aria-label="How it works">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="It&apos;s Simple"
            title="How It Works"
            subtitle="No membership required. Just show up and save."
            className="mb-12"
          />
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Fresh Inventory Daily",
                body: "New merchandise arrives regularly from major retailers like Amazon, Target, and Walmart.",
              },
              {
                step: "02",
                title: "Deep Discounts",
                body: "Everything is priced at a fraction of retail — from open-box electronics to new household goods.",
              },
              {
                step: "03",
                title: "Shop & Save",
                body: "Browse our store in Montgomery, AL. No fees, no membership, no fuss. Just savings.",
              },
            ].map(({ step, title, body }) => (
              <div key={step} className="flex flex-col gap-3">
                <span className="font-display text-5xl font-black text-[var(--border)] leading-none">
                  {step}
                </span>
                <h3 className="font-bold text-lg text-[var(--foreground)]">{title}</h3>
                <p className="text-[var(--muted-foreground)] text-sm leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Visit Us CTA ─────────────────────────────────────────────────── */}
      <section className="bg-[var(--accent)] py-14" aria-label="Visit us">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-white">
            <h2 className="font-display text-2xl sm:text-3xl font-black">
              Come See Us in Montgomery, AL
            </h2>
            <p className="mt-2 text-white/80 flex items-center gap-2">
              <MapPin size={14} aria-hidden />
              2807 Lower Wetumpka Rd, Montgomery, AL 36110
            </p>
            <p className="mt-1 text-white/80 flex items-center gap-2">
              <Clock size={14} aria-hidden />
              Mon–Sat 9AM–7PM · Sun 12PM–5PM
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button
              variant="navy"
              size="lg"
              className="bg-white text-[var(--accent)] hover:bg-white/90"
              asChild
            >
              <Link href="/visit">Get Directions</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-white text-white hover:bg-white/10"
              asChild
            >
              <Link href="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

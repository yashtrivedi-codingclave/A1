import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Clock, ArrowRight, Package, Star, Truck, RefreshCw, BadgePercent, ShoppingBag, DoorOpen, Zap, Eye, CheckCircle } from "lucide-react";
import { cacheLife } from "next/cache";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/sections/section-heading";
import { ProductCard } from "@/components/product/product-card";
import { CategoryTile } from "@/components/product/category-tile";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { HomeHeroSlides } from "@/components/sections/home-hero-slides";
import { HOME_HERO_KEY, parseHeroSlides } from "@/lib/home-hero";
import { cn } from "@/lib/utils";
import {
  getCachedCategories, getCachedNewArrivals,
  getCachedAvailablePallets, getCachedSetting,
} from "@/lib/cached";
import type { ProductCardData } from "@/components/product/product-card";

export const metadata: Metadata = {
  title: { absolute: "A1 Liquidation & Bargain Outlet | Discount Liquidation Store in Montgomery, AL" },
  description:
    "Shop More. Spend Less. Save Plenty. Overstock, open-box and clearance household goods, electronics and tools at deep discounts, plus wholesale pallets in Montgomery, AL.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  "use cache";
  cacheLife("minutes");
  const [categories, newArrivals, openPallets, heroSetting] =
    await Promise.all([
      getCachedCategories(),
      getCachedNewArrivals(),
      getCachedAvailablePallets(3),
      getCachedSetting(HOME_HERO_KEY),
    ]);
  const heroSlides = parseHeroSlides(heroSetting?.value) ?? [];

  return (
    <>
      <h1 className="sr-only">A1 Liquidation &amp; Bargain Outlet</h1>
      <HomeHeroSlides slides={heroSlides} />

      {/* ── Info strip ───────────────────────────────────────────────────── */}
      <section className="bg-[var(--red-600)]" aria-label="Store highlights">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <ul className="grid grid-cols-2 divide-x divide-white/20 sm:grid-cols-4">
            {[
              { icon: Package, text: "New Inventory Daily" },
              { icon: Star,    text: "Major Retailer Stock" },
              { icon: Truck,   text: "Pallet Sales Available" },
              { icon: MapPin,  text: "Montgomery, AL" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center justify-center gap-2 py-3.5 px-2 text-white">
                <Icon size={15} className="shrink-0 opacity-80" aria-hidden />
                <span className="text-xs font-bold sm:text-sm tracking-wide">{text}</span>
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
                    image: cat.image ?? undefined,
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
      <section className="bg-[var(--navy-900)] py-14 md:py-20" aria-label="Pallet sales">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <div className="flex items-center justify-center gap-3 flex-wrap mb-6">
            <span className="inline-block rounded-full border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white/60">
              Wholesale
            </span>
            {openPallets.length === 0 && (
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--red-600)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white animate-pulse">
                Coming Soon
              </span>
            )}
          </div>
          <SectionHeading
            eyebrow=""
            title="Pallet Sales"
            subtitle="Buy in bulk from Home Depot, Costco, Target, Amazon and many more. New inventory arrives every week."
            className="text-white [--foreground:white] [--muted-foreground:rgba(255,255,255,0.6)]"
          />

          {openPallets.length > 0 ? (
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
                    {p.a1Price != null && ` · A1LB price available`}
                  </p>
                  {p.totalRetail != null && p.a1Price != null && (
                    <SavingsBadge retail={p.totalRetail} a1={p.a1Price} className="mt-3" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: "New Inventory", value: "Every Week", sub: "Fresh pallets weekly" },
                { label: "Wholesale Savings", value: "Pallet Pricing", sub: "See the price on each listed pallet" },
                { label: "Sources", value: "Major Retailers", sub: "Home Depot, Costco, Target, Amazon & more" },
              ].map(({ label, value, sub }) => (
                <div key={label} className="rounded-[var(--radius)] border border-white/10 bg-white/5 p-5 text-left">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/40">{label}</p>
                  <p className="mt-1 font-display text-xl font-black text-white">{value}</p>
                  <p className="mt-1 text-sm text-white/50">{sub}</p>
                </div>
              ))}
            </div>
          )}

          <Button variant="primary" size="lg" className="mt-8" asChild>
            <Link href="/pallets">{openPallets.length > 0 ? "View All Pallets" : "Browse Pallet Sales"} <ArrowRight size={16} aria-hidden /></Link>
          </Button>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section className="bg-[var(--silver-100)] py-16 md:py-24" aria-label="How it works">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Header */}
          <div className="text-center mb-14">
            <span className="inline-block rounded-full bg-[var(--red-600)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white mb-4">
              It&apos;s Simple
            </span>
            <h2 className="font-display text-3xl font-black text-[var(--navy-900)] sm:text-4xl md:text-5xl">
              How It Works
            </h2>
            <p className="mt-3 text-[var(--muted-foreground)] text-base max-w-md mx-auto">
              Just show up and save.
            </p>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              {
                Icon: RefreshCw,
                step: "01",
                title: "Fresh Inventory Every Week",
                body: "New merchandise arrives every week from Home Depot, Costco, Target & Amazon and many more.",
                iconBg: "bg-red-50",
                iconColor: "text-[var(--red-600)]",
                stepColor: "text-[var(--red-600)]",
                borderAccent: "border-t-[var(--red-600)]",
              },
              {
                Icon: BadgePercent,
                step: "02",
                title: "Deep Discounts",
                body: "Compare each A1 price with the listed retail price. Open-box electronics, household goods, and more.",
                iconBg: "bg-amber-50",
                iconColor: "text-amber-600",
                stepColor: "text-amber-600",
                borderAccent: "border-t-amber-400",
              },
              {
                Icon: ShoppingBag,
                step: "03",
                title: "Walk In & Check Out Fast",
                body: "Easy walk-in with no appointment needed. Products are clearly displayed so you can find deals quickly — and checkout is fast.",
                iconBg: "bg-emerald-50",
                iconColor: "text-emerald-600",
                stepColor: "text-emerald-600",
                borderAccent: "border-t-emerald-400",
              },
            ].map(({ Icon, step, title, body, iconBg, iconColor, stepColor, borderAccent }, i) => (
              <div
                key={step}
                className={cn(
                  "relative flex flex-col rounded-2xl border border-[var(--silver-200)] bg-white p-7 overflow-hidden shadow-sm",
                  "border-t-4",
                  borderAccent
                )}
              >
                {/* Large ghost step number */}
                <span
                  className="pointer-events-none absolute -bottom-4 -right-1 font-display font-black leading-none select-none text-[var(--silver-200)]"
                  aria-hidden
                  style={{ fontSize: "7rem" }}
                >
                  {step}
                </span>

                {/* Icon */}
                <div className={cn("mb-5 flex h-12 w-12 items-center justify-center rounded-xl", iconBg)}>
                  <Icon size={22} className={iconColor} aria-hidden />
                </div>

                {/* Step label */}
                <span className={cn("mb-2 text-xs font-black uppercase tracking-widest", stepColor)}>
                  Step {i + 1}
                </span>

                <h3 className="font-bold text-lg text-[var(--navy-900)] leading-snug">{title}</h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)] leading-relaxed">{body}</p>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="mt-12 flex flex-col items-center gap-3 text-center">
            <p className="text-[var(--muted-foreground)] text-sm">Ready to start saving?</p>
            <Button variant="primary" size="lg" asChild>
              <Link href="/shop">Browse Products <ArrowRight size={16} aria-hidden /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Why Shop With Us ──────────────────────────────────────────────── */}
      <section className="bg-[var(--navy-900)] py-16 md:py-24" aria-label="Why shop with us">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-12">
            <span className="inline-block rounded-full border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white/60 mb-4">
              The Experience
            </span>
            <h2 className="font-display text-3xl font-black text-white sm:text-4xl">
              Why Shoppers Love Us
            </h2>
          </div>

          <div className="flex flex-col divide-y divide-white/10">
            {[
              {
                Icon: DoorOpen,
                num: "01",
                title: "Easy Walk-In",
                body: "No appointment, no membership, no sign-up. Just walk through the door and start browsing — anytime we're open.",
                color: "text-sky-400",
                bg: "bg-sky-400/10",
              },
              {
                Icon: Eye,
                num: "02",
                title: "High Product Visibility",
                body: "Items are clearly organized and labeled so you can see everything at a glance. Easy to browse, easy to spot great deals.",
                color: "text-amber-400",
                bg: "bg-amber-400/10",
              },
              {
                Icon: Zap,
                num: "03",
                title: "Fast Checkout",
                body: "Skip the long lines. Our checkout is quick and smooth — you're in, you save, you're out.",
                color: "text-emerald-400",
                bg: "bg-emerald-400/10",
              },
            ].map(({ Icon, num, title, body, color, bg }) => (
              <div key={num} className="flex items-start gap-6 py-8 group">
                <div className={`shrink-0 flex h-14 w-14 items-center justify-center rounded-2xl ${bg}`}>
                  <Icon size={28} className={color} aria-hidden />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className={`text-xs font-black uppercase tracking-widest ${color}`}>{num}</span>
                    <h3 className="font-display text-xl font-black text-white">{title}</h3>
                  </div>
                  <p className="text-sm text-white/50 leading-relaxed max-w-lg">{body}</p>
                </div>
                <CheckCircle size={20} className={`shrink-0 mt-1 ${color} opacity-70`} aria-hidden />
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
              Mon Closed · Tue–Fri 10AM–6PM · Sat 11AM–7PM · Sun 11AM–5PM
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

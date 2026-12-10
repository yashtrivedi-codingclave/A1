import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Clock, ArrowRight, Package, Star, Truck, RefreshCw, BadgePercent, ShoppingBag, DoorOpen, Zap, Eye, CheckCircle } from "lucide-react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStoreStatus } from "@/lib/hours";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/sections/section-heading";
import { ProductCard } from "@/components/product/product-card";
import { CategoryTile } from "@/components/product/category-tile";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { HeroParallax } from "@/components/sections/hero-parallax";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/components/product/product-card";

export const instant = false;

export const metadata: Metadata = {
  title: "A1 Liquidation & Bargain Outlet | Montgomery, AL",
  description:
    "Shop More. Spend Less. Save Plenty. Big savings on household goods, electronics and more in Montgomery, AL.",
};

export default async function HomePage() {
  await connection();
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
      <section className="relative bg-[var(--navy-950)] overflow-hidden" aria-label="Hero">
        {/* Subtle dot-grid texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          aria-hidden
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        {/* Bottom fade into page */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--navy-950)] to-transparent z-10" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-16 sm:pt-10 sm:pb-24 md:pt-14 md:pb-32">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-8 items-center">

            {/* ── Left: copy ── */}
            <div className="flex flex-col">
              {/* Eyebrow */}
              <div className="flex items-center gap-3 hero-slide-left" style={{ animationDelay: "0ms" }}>
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--red-600)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
                  Now Open · Montgomery, AL
                </span>
                {/* Store status */}
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold",
                    storeStatus.open
                      ? "border-white/30 bg-white/10 text-white"
                      : "border-white/20 bg-white/5 text-white/60"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-1.5 w-1.5 rounded-full",
                      storeStatus.open ? "bg-white" : "bg-white/40"
                    )}
                    aria-hidden
                  />
                  {storeStatus.open ? `Open · Closes ${storeStatus.closesAt}` : "Closed"}
                </span>
              </div>

              {/* Headline */}
              <HeroParallax>
                <h1
                  className="mt-6 font-display font-black leading-[1.05] text-white hero-slide-left"
                  style={{ fontSize: "clamp(2.75rem, 6vw, 5rem)", animationDelay: "80ms" }}
                >
                  Say{" "}
                  <span
                    className="relative inline-block"
                    style={{
                      WebkitTextStroke: "2px var(--red-600)",
                      color: "transparent",
                    }}
                  >
                    NO
                  </span>
                  {" "}to
                  <br />
                  Retail Prices.
                </h1>
              </HeroParallax>

              <p className="mt-5 text-base sm:text-lg text-white/65 leading-relaxed max-w-lg hero-fade-up" style={{ animationDelay: "200ms" }}>
                Shop liquidation deals from Home Depot, Costco, Target & Amazon and many more.{" "}
                <span className="font-black text-white">
                  50–80% discounted
                </span>{" "}
                prices. New inventory arrives every week.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-wrap gap-3 hero-fade-up" style={{ animationDelay: "300ms" }}>
                <Button variant="primary" size="lg" asChild>
                  <Link href="/shop">
                    Shop Now <ArrowRight size={18} aria-hidden />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 text-white hover:bg-white/10 hover:text-white hover:border-white/50"
                  asChild
                >
                  <Link href="/deals">Today&apos;s Deals</Link>
                </Button>
              </div>

              {/* Trust row */}
              <div className="mt-10 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-3 hero-fade-up" style={{ animationDelay: "380ms" }}>
                {[
                  { icon: Package,       label: "Fresh stock every week" },
                  { icon: DoorOpen,      label: "Easy walk-in, no hassle" },
                  { icon: Zap,           label: "Fast checkout" },
                ].map(({ icon: Icon, label }) => (
                  <span key={label} className="flex items-center gap-2 text-sm text-white/50">
                    <Icon size={14} className="text-[var(--red-400)] shrink-0" aria-hidden />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* ── Right: savings showcase ── */}
            <div className="relative flex flex-col gap-4 lg:pl-8" aria-hidden>
              {/* Big savings number */}
              <div className="rounded-2xl border border-[var(--navy-800)] bg-[var(--navy-900)] p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-white/50 mb-1">Average savings</p>
                <p className="font-display font-black text-white leading-none" style={{ fontSize: "clamp(3.5rem, 7vw, 5.5rem)" }}>
                  50–80<span className="text-[var(--red-500)]">%</span>
                </p>
                <p className="mt-1 text-sm text-white/50">off original retail price</p>
              </div>

              {/* Three stat cards */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "137+", label: "Products in\nstock now" },
                  { value: "$0–$15", label: "Bin\nsales" },
                  { value: "6",    label: "Pallets\navailable" },
                ].map(({ value, label }) => (
                  <div
                    key={value}
                    className="rounded-xl border border-[var(--navy-800)] bg-[var(--navy-900)] p-4 text-center"
                  >
                    <p className="font-display text-2xl font-black text-white leading-none">{value}</p>
                    <p className="mt-1.5 text-[11px] text-white/45 leading-snug whitespace-pre-line">{label}</p>
                  </div>
                ))}
              </div>

              {/* Source retailer logos strip */}
              <div className="rounded-xl border border-[var(--navy-800)] bg-[var(--navy-900)] px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/35 mb-3">Sourced from major retailers</p>
                <div className="flex items-center gap-4 flex-wrap">
                  {["Home Depot", "Costco", "Target", "Amazon"].map((r) => (
                    <span key={r} className="text-xs font-bold text-white/40 tracking-wide">{r}</span>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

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
            subtitle="Buy in bulk from Home Depot, Costco, Target, Amazon and many more — 50–80% off retail. New inventory arrives every week."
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
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: "New Inventory", value: "Every Week", sub: "Fresh pallets weekly" },
                { label: "Wholesale Savings", value: "50–80%", sub: "Off original retail price" },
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
            <Link href="/pallets">{openPallets.length > 0 ? "View All Pallets" : "Learn More"} <ArrowRight size={16} aria-hidden /></Link>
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
                body: "New merchandise arrives every week from Home Depot, Costco, Target & Amazon and many more — 50–80% off retail, something new every week.",
                iconBg: "bg-red-50",
                iconColor: "text-[var(--red-600)]",
                stepColor: "text-[var(--red-600)]",
                borderAccent: "border-t-[var(--red-600)]",
              },
              {
                Icon: BadgePercent,
                step: "02",
                title: "Deep Discounts",
                body: "Everything is priced 50–80% below retail. Open-box electronics, household goods, and more.",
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

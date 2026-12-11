import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Tag, Flame, CalendarDays, Package, Star,
  ArrowRight, Bell, ShoppingBag, Boxes, Clock,
} from "lucide-react";
import type { ProductCardData } from "@/components/product/product-card";

export const metadata: Metadata = {
  title: "Deals & Specials",
  description: "Current deals, bin sales, and clearance specials at A1 Liquidation & Bargain Outlet. New inventory arrives every week from Home Depot, Costco, Target & Amazon and many more — 50% to 80% off retail.",
};

const BIN_TIERS = [
  { range: "$0 – $5",   label: "Value Bin",   desc: "Everyday essentials and small finds at the lowest price.",  color: "from-[var(--navy-800)]/30 to-[var(--navy-800)]/5", accent: "text-[var(--silver-300)]", border: "border-[var(--navy-700)]/40" },
  { range: "$5 – $10",  label: "Deal Bin",    desc: "Kitchen, home, and general merchandise at a sweet spot.",   color: "from-[var(--red-700)]/30 to-[var(--red-700)]/5",   accent: "text-[var(--red-300)]",    border: "border-[var(--red-600)]/40"  },
  { range: "$10 – $15", label: "Premium Bin", desc: "Higher-value items — electronics, tools, and more.",        color: "from-[var(--navy-600)]/30 to-[var(--navy-600)]/5", accent: "text-[var(--navy-200)]",   border: "border-[var(--navy-500)]/40" },
];

const REGULAR_DEALS = [
  {
    icon: Flame,
    label: "Weekly Hot Deal",
    day: "Every Week",
    description: "One special item, deeply discounted — every week. Come in early and grab it before it's gone. First come, first served.",
    color: "text-[var(--red-600)]",
    bg: "bg-[var(--red-50)] border-[var(--red-200)]",
  },
  {
    icon: Package,
    label: "Bundle Deals",
    day: "Ongoing",
    description: "Buy more, save more. Grab matching sets or curated bundles at a steep discount.",
    color: "text-[var(--silver-600)]",
    bg: "bg-[var(--silver-100)] border-[var(--silver-300)]",
  },
];

const CLEARANCE_DEALS = [
  {
    icon: Tag,
    label: "Friday Clearance",
    day: "Every Friday",
    description: "Whatever didn't sell this week goes clearance on Friday. Last chance prices — once it's gone, it's gone forever.",
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
    badge: "Last Chance",
    badgeColor: "bg-amber-500",
  },
  {
    icon: CalendarDays,
    label: "End-of-Week Markdowns",
    day: "Every Friday",
    description: "Items marked down at the end of each week to make room for new stock. Fresh deals every Friday.",
    color: "text-orange-600",
    bg: "bg-orange-50 border-orange-200",
    badge: "Price Drop",
    badgeColor: "bg-orange-500",
  },
];

export default async function DealsPage() {
  "use cache";
  cacheLife("minutes");
  const now = new Date();
  const [deals, clearance] = await Promise.all([
    prisma.deal
      .findMany({
        where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
        select: {
          id: true, type: true, title: true, description: true,
          bannerText: true, endsAt: true,
          products: {
            select: {
              id: true, dealPrice: true,
              product: {
                select: {
                  id: true, slug: true, title: true, brand: true,
                  condition: true, qty: true, a1Price: true, retailPrice: true,
                  isNewArrival: true, isClearance: true,
                  status: true, deletedAt: true,
                  images: { select: { url: true, alt: true }, take: 1 },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    prisma.product
      .findMany({
        where: { status: "ACTIVE", isClearance: true, deletedAt: null },
        select: { id: true, slug: true, title: true, brand: true, condition: true, qty: true, a1Price: true, retailPrice: true, isNewArrival: true, isClearance: true, images: { select: { url: true, alt: true }, take: 1 } },
        orderBy: { a1Price: "asc" },
        take: 12,
      })
      .catch(() => []),
  ]);


  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)]/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent)] border border-[var(--accent)]/30">
            <Tag size={12} aria-hidden /> Limited Time
          </span>
          <h1 className="mt-4 font-display text-4xl font-black text-white sm:text-5xl">
            Deals &amp; Specials
          </h1>
          <p className="mt-3 text-white/70 text-lg max-w-xl mx-auto">
            Prices drop throughout the week. Come in early — inventory moves fast and deals don&apos;t last.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="md" asChild>
              <Link href="/shop">Browse All Products</Link>
            </Button>
            <Button variant="outline" size="md" className="border-white/30 text-white hover:bg-white/10" asChild>
              <Link href="/contact">Get Deal Alerts</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Bin Sale Pricing Strip */}
      <div className="bg-[var(--navy-900)] text-white py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <span className="inline-block rounded-full border border-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/50 mb-3">In-Store</span>
              <h2 className="font-display text-3xl font-black text-white sm:text-4xl">Bin Sale Pricing</h2>
              <p className="mt-2 text-sm text-white/50 max-w-sm">Dig through our bins and grab a deal. Three price ranges — every item clearly marked.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {BIN_TIERS.map(({ range, label, desc, color, accent, border }) => (
              <div
                key={range}
                className={`relative overflow-hidden rounded-2xl border ${border} bg-gradient-to-br ${color} p-7`}
              >
                <p className={`text-xs font-bold uppercase tracking-widest ${accent} mb-3`}>{label}</p>
                <p className={`font-display text-4xl font-black text-white mb-3 leading-none`}>{range}</p>
                <p className="text-sm text-white/50 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs text-white/30">
            * Bin prices apply to select items. Availability varies by visit. Come in to see what&apos;s in the bins today.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-16">

        {/* Featured deals from DB — one section per deal */}
        {deals.map((deal) => {
          const activeProducts = deal.products.filter(
            ({ product }) => product.status === "ACTIVE" && !product.deletedAt
          );
          if (activeProducts.length === 0) return null;

          const TYPE_COLORS: Record<string, string> = {
            DEAL_OF_DAY: "bg-[var(--red-600)]",
            WEEKLY:      "bg-[var(--red-600)]",
            WEEKEND:     "bg-purple-600",
            BUNDLE:      "bg-[var(--silver-600)]",
            LIMITED:     "bg-orange-500",
            CLEARANCE:   "bg-amber-500",
          };
          const badgeBg = TYPE_COLORS[deal.type] ?? "bg-[var(--red-600)]";

          return (
            <section key={deal.id} aria-label={deal.title}>
              {/* Deal header */}
              <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest text-white mb-3 ${badgeBg}`}>
                    <Flame size={11} aria-hidden />
                    {deal.type.replace(/_/g, " ")}
                  </span>
                  <h2 className="font-display text-2xl font-black sm:text-3xl">{deal.title}</h2>
                  {deal.description && (
                    <p className="mt-1 text-[var(--muted-foreground)] max-w-xl">{deal.description}</p>
                  )}
                  {deal.bannerText && (
                    <p className="mt-2 font-black text-3xl text-[var(--accent)]">{deal.bannerText}</p>
                  )}
                </div>
                {deal.endsAt && (
                  <span className="inline-flex items-center gap-1.5 shrink-0 rounded-full border border-[var(--border)] bg-[var(--muted)] px-4 py-2 text-xs font-semibold text-[var(--muted-foreground)]">
                    <Clock size={12} aria-hidden />
                    Ends {new Date(deal.endsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                )}
              </div>

              {/* Product cards grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {activeProducts.map(({ id, product, dealPrice }) => {
                  const cardProduct = {
                    ...product,
                    // show deal price as the sale price; original a1Price becomes the "retail" so the % off badge shows
                    a1Price: dealPrice ?? product.a1Price,
                    retailPrice: dealPrice ? product.a1Price : product.retailPrice,
                  };
                  return (
                    <div key={id} className="relative">
                      {dealPrice && (
                        <span className="absolute top-2 left-2 z-10 rounded-full bg-[var(--red-600)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white shadow">
                          Deal Price
                        </span>
                      )}
                      <ProductCard product={cardProduct as unknown as ProductCardData} />
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* How deals work */}
        <section aria-label="Deal types" className="space-y-10">
          <SectionHeading
            eyebrow="How It Works"
            title="Types of Deals We Offer"
            subtitle="From weekly hot deals to clearance — there's always a reason to come back."
            align="center"
            className="mb-2"
          />

          {/* Regular Deals */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--red-600)] px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
                <Flame size={11} aria-hidden /> Live Now
              </span>
              <h3 className="font-bold text-[var(--foreground)]">Regular Deals</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {REGULAR_DEALS.map(({ icon: Icon, label, day, description, color, bg }) => (
                <div key={label} className={`rounded-[var(--radius-lg)] border p-5 flex flex-col gap-3 ${bg}`}>
                  <div className="flex items-start justify-between gap-2">
                    <Icon size={24} className={color} aria-hidden />
                    <span className={`text-[10px] font-black uppercase tracking-wider rounded-full px-2.5 py-1 ${color} bg-white/60 border border-current/20 whitespace-nowrap`}>
                      {day}
                    </span>
                  </div>
                  <h3 className="font-bold text-base">{label}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Clearance */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
                <Tag size={11} aria-hidden /> Clearance
              </span>
              <h3 className="font-bold text-[var(--foreground)]">Last Chance Prices</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CLEARANCE_DEALS.map(({ icon: Icon, label, day, description, color, bg, badge, badgeColor }) => (
                <div key={label} className={`rounded-[var(--radius-lg)] border p-5 flex flex-col gap-3 ${bg}`}>
                  <div className="flex items-start justify-between gap-2">
                    <Icon size={24} className={color} aria-hidden />
                    <div className="flex gap-2">
                      <span className={`text-[10px] font-black uppercase tracking-wider rounded-full px-2.5 py-1 text-white ${badgeColor} whitespace-nowrap`}>
                        {badge}
                      </span>
                      <span className={`text-[10px] font-black uppercase tracking-wider rounded-full px-2.5 py-1 ${color} bg-white/60 border border-current/20 whitespace-nowrap`}>
                        {day}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-bold text-base">{label}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Pallet Sales — Coming Soon */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--navy-700)] px-3 py-1 text-xs font-bold uppercase tracking-widest text-white animate-pulse">
                <Boxes size={11} aria-hidden /> Coming Soon
              </span>
              <h3 className="font-bold text-[var(--foreground)]">Pallet Sales</h3>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--navy-200)] bg-[var(--navy-900)] p-6 flex flex-col sm:flex-row gap-6 items-start">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <Boxes size={24} className="text-white/70" aria-hidden />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <h3 className="font-bold text-lg text-white">Wholesale Pallet Deals</h3>
                  <span className="rounded-full bg-[var(--red-600)] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">Coming Soon</span>
                </div>
                <p className="text-sm text-white/60 leading-relaxed max-w-lg">
                  Buy full pallets from Home Depot, Costco, Target & Amazon and many more — 50% to 80% off retail.
                  New pallet inventory arrives every week. Perfect for resellers and bulk buyers.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["50% to 80% off retail", "New inventory every week", "Full manifests", "No license required"].map((tag) => (
                    <span key={tag} className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/50 font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-5">
                  <Button variant="primary" size="sm" asChild>
                    <Link href="/pallets">View Pallet Sales <ArrowRight size={13} aria-hidden /></Link>
                  </Button>
                </div>
              </div>
              <div className="shrink-0 text-right hidden sm:block">
                <p className="text-xs font-bold uppercase tracking-widest text-white/30 mb-1">Wholesale savings</p>
                <p className="font-display font-black text-white leading-none text-5xl">
                  50% to 80<span className="text-[var(--red-500)]">%</span>
                </p>
                <p className="text-xs text-white/40 mt-1">off retail</p>
              </div>
            </div>
          </div>
        </section>

        {/* Why shop section */}
        <section className="rounded-[var(--radius-xl)] bg-[var(--navy-900)] text-white px-6 py-10 sm:px-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center">
            {[
              { icon: Star,       stat: "50% to 80%",         label: "Off retail prices" },
              { icon: ShoppingBag, stat: "Every Week",    label: "Fresh inventory arrives" },
              { icon: Bell,       stat: "Open To All",    label: "Everyone is welcome" },
            ].map(({ icon: Icon, stat, label }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <Icon size={28} className="text-[var(--red-400)]" aria-hidden />
                <p className="font-display font-black text-3xl">{stat}</p>
                <p className="text-sm text-white/70">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Clearance products */}
        {clearance.length > 0 && (
          <section aria-label="Clearance items">
            <SectionHeading eyebrow="Clearance" title="Clearance Items" align="left" className="mb-6" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {clearance.map((p, index) => (
                <ProductCard key={p.id} product={p as unknown as ProductCardData} imagePriority={index < 4} />
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--muted)] p-8 sm:p-12 text-center">
          <Tag size={36} className="mx-auto text-[var(--accent)] mb-4" aria-hidden />
          <h2 className="font-display text-2xl font-black sm:text-3xl">Want to Be the First to Know?</h2>
          <p className="mt-3 max-w-md mx-auto text-[var(--muted-foreground)]">
            Drop us a message and we&apos;ll notify you when new deals and pallets hit the floor.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="lg" asChild>
              <Link href="/contact">
                Get Deal Alerts <ArrowRight size={16} aria-hidden />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/visit">Store Hours &amp; Location</Link>
            </Button>
          </div>
        </section>

      </div>
    </div>
  );
}

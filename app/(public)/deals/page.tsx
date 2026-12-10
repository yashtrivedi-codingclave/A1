import type { Metadata } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import {
  Tag, Flame, CalendarDays, Package, Star,
  ArrowRight, Bell, ShoppingBag,
} from "lucide-react";
import type { ProductCardData } from "@/components/product/product-card";

export const instant = false;

export const metadata: Metadata = {
  title: "Deals & Specials",
  description: "Current deals, bin sales, and clearance specials at A1 Liquidation & Bargain Outlet. New inventory arrives every week from Home Depot, Costco, Target & Amazon and many more — 50–80% off retail.",
};

const BIN_TIERS = [
  { range: "$0 – $5",   label: "Value Bin",   desc: "Everyday essentials and small finds at the lowest price.",  color: "from-[var(--navy-800)]/30 to-[var(--navy-800)]/5", accent: "text-[var(--silver-300)]", border: "border-[var(--navy-700)]/40" },
  { range: "$5 – $10",  label: "Deal Bin",    desc: "Kitchen, home, and general merchandise at a sweet spot.",   color: "from-[var(--red-700)]/30 to-[var(--red-700)]/5",   accent: "text-[var(--red-300)]",    border: "border-[var(--red-600)]/40"  },
  { range: "$10 – $15", label: "Premium Bin", desc: "Higher-value items — electronics, tools, and more.",        color: "from-[var(--navy-600)]/30 to-[var(--navy-600)]/5", accent: "text-[var(--navy-200)]",   border: "border-[var(--navy-500)]/40" },
];

const DEAL_TYPES = [
  {
    icon: Flame,
    label: "Deal of the Tuesday",
    day: "Every Tuesday",
    description: "One special item, one day only — every Tuesday. Come in on a Tuesday and grab it before it's gone. First come, first served.",
    color: "text-[var(--red-600)]",
    bg: "bg-[var(--red-50)] border-[var(--red-200)]",
  },
  {
    icon: CalendarDays,
    label: "Friday Pallet Specials",
    day: "Every Friday",
    description: "Fresh pallet deals drop every Friday. Handpicked items straight off the pallet at seriously low prices.",
    color: "text-[var(--navy-600)]",
    bg: "bg-[var(--navy-50)] border-[var(--navy-200)]",
  },
  {
    icon: Package,
    label: "Bundle Deals",
    day: "Ongoing",
    description: "Buy more, save more. Grab matching sets or curated bundles at a steep discount.",
    color: "text-[var(--silver-600)]",
    bg: "bg-[var(--silver-100)] border-[var(--silver-300)]",
  },
  {
    icon: Tag,
    label: "Friday Clearance",
    day: "Every Friday",
    description: "Whatever didn't sell from this week's pallet goes clearance next Friday. Last chance prices — once it's gone, it's gone.",
    color: "text-[var(--accent)]",
    bg: "bg-[var(--red-50)] border-[var(--red-200)]",
  },
];

export default async function DealsPage() {
  await connection();
  const now = new Date();
  const [deals, clearance] = await Promise.all([
    prisma.deal
      .findMany({
        where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
        include: {
          products: {
            include: { product: { include: { images: { take: 1 } } } },
          },
        },
        orderBy: { createdAt: "desc" },
      })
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

        {/* Featured deals from DB */}
        {deals.length > 0 && (
          <section aria-label="Featured deals">
            <SectionHeading eyebrow="This Week" title="Featured Deals" align="left" className="mb-6" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {deals.map((deal) => (
                <div
                  key={deal.id}
                  className="rounded-[var(--radius-lg)] border-2 border-[var(--red-600)] bg-[var(--card)] p-5"
                >
                  <span className="inline-block rounded bg-[var(--red-600)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                    {deal.type.replace(/_/g, " ")}
                  </span>
                  <h3 className="mt-2 font-display font-bold text-xl">{deal.title}</h3>
                  {deal.description && (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">{deal.description}</p>
                  )}
                  {deal.bannerText && (
                    <p className="mt-3 font-black text-2xl text-[var(--accent)]">{deal.bannerText}</p>
                  )}
                  {deal.products.some(({ product }) => product.status === "ACTIVE" && !product.deletedAt) && (
                    <div className="mt-4 border-t border-[var(--border)] pt-3">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--muted-foreground)]">Products in this deal</p>
                      <ul className="flex flex-col gap-2">
                        {deal.products
                          .filter(({ product }) => product.status === "ACTIVE" && !product.deletedAt)
                          .map(({ id, product, dealPrice }) => (
                            <li key={id}>
                              <Link href={`/shop/${product.slug}`} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-[var(--muted)]">
                                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-[var(--silver-100)]">
                                  {product.images[0] && <Image src={product.images[0].url} alt={product.images[0].alt ?? product.title} fill sizes="40px" className="object-cover" />}
                                </span>
                                <span className="min-w-0 flex-1 truncate text-sm font-medium">{product.title}</span>
                                <span className="shrink-0 text-sm font-bold">${Number(dealPrice ?? product.a1Price).toFixed(2)}</span>
                              </Link>
                            </li>
                          ))}
                      </ul>
                    </div>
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

        {/* How deals work */}
        <section aria-label="Deal types">
          <SectionHeading
            eyebrow="How It Works"
            title="Types of Deals We Offer"
            subtitle="From weekly deals to Friday clearance — there's always a reason to come back."
            align="center"
            className="mb-8"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEAL_TYPES.map(({ icon: Icon, label, day, description, color, bg }) => (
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
        </section>

        {/* Why shop section */}
        <section className="rounded-[var(--radius-xl)] bg-[var(--navy-900)] text-white px-6 py-10 sm:px-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center">
            {[
              { icon: Star,       stat: "50–80%",         label: "Off retail prices" },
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

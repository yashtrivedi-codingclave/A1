import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Tag, Flame, CalendarDays, Package, Clock, Star,
  ArrowRight, Bell, ShoppingBag,
} from "lucide-react";
import type { ProductCardData } from "@/components/product/product-card";

export const instant = false;

export const metadata: Metadata = {
  title: "Deals & Specials",
  description: "Current deals, bin sales, and clearance specials at A1 Liquidation & Bargain Outlet. Prices drop daily — come early for the best selection.",
};

const BIN_SCHEDULE = [
  { day: "Monday",    price: "$7",  label: "New Pallet Day",   highlight: false },
  { day: "Tuesday",   price: "$7",  label: "Full Price",        highlight: false },
  { day: "Wednesday", price: "$5",  label: "Mid-Week Drop",     highlight: true  },
  { day: "Thursday",  price: "$5",  label: "Mid-Week Drop",     highlight: true  },
  { day: "Friday",    price: "$3",  label: "Weekend Special",   highlight: true  },
  { day: "Saturday",  price: "$3",  label: "Weekend Special",   highlight: true  },
  { day: "Sunday",    price: "$1",  label: "Dollar Day",        highlight: true  },
];

const DEAL_TYPES = [
  {
    icon: Flame,
    label: "Deal of the Day",
    description: "One incredible item, one day only. First come, first served — quantities extremely limited.",
    color: "text-orange-500",
    bg: "bg-orange-50 border-orange-200",
  },
  {
    icon: CalendarDays,
    label: "Weekly Specials",
    description: "Fresh deals every Monday. New pallets hit the floor and prices are at their lowest.",
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
  },
  {
    icon: Package,
    label: "Bundle Deals",
    description: "Buy more, save more. Grab matching sets or curated bundles at a steep discount.",
    color: "text-purple-600",
    bg: "bg-purple-50 border-purple-200",
  },
  {
    icon: Tag,
    label: "Clearance",
    description: "Final markdowns on overstocked and end-of-line items. Prices won't go lower than this.",
    color: "text-[var(--accent)]",
    bg: "bg-red-50 border-red-200",
  },
];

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

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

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
      <div className="bg-[var(--navy-900)] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          <div className="flex items-center gap-3 mb-5">
            <Clock size={18} className="text-[var(--yellow-400)]" aria-hidden />
            <h2 className="font-bold text-lg">Bin Sale Pricing Schedule</h2>
            <span className="ml-auto text-xs text-white/50 hidden sm:block">Prices reset every Monday with new inventory</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {BIN_SCHEDULE.map(({ day, price, label, highlight }) => {
              const isToday = day === today;
              return (
                <div
                  key={day}
                  className={`relative flex flex-col items-center rounded-lg py-3 px-1 text-center border transition-all ${
                    isToday
                      ? "border-[var(--yellow-400)] bg-[var(--yellow-400)]/10 ring-1 ring-[var(--yellow-400)]"
                      : highlight
                      ? "border-white/10 bg-white/5"
                      : "border-white/5 bg-white/[0.03]"
                  }`}
                >
                  {isToday && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[var(--yellow-400)] px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[var(--navy-900)]">
                      Today
                    </span>
                  )}
                  <span className="text-[10px] font-medium text-white/60 mt-1">{day.slice(0, 3)}</span>
                  <span className={`text-2xl font-black mt-1 ${isToday ? "text-[var(--yellow-400)]" : highlight ? "text-white" : "text-white/50"}`}>
                    {price}
                  </span>
                  <span className="text-[9px] text-white/40 mt-0.5 leading-tight hidden sm:block">{label}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-white/40 text-center">
            * Bin sale prices apply to select items. Prices and schedule subject to change. Visit the store for details.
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
                  className="rounded-[var(--radius-lg)] border-2 border-[var(--yellow-400)] bg-[var(--card)] p-5"
                >
                  <span className="inline-block rounded bg-[var(--yellow-400)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[var(--navy-900)]">
                    {deal.type.replace(/_/g, " ")}
                  </span>
                  <h3 className="mt-2 font-display font-bold text-xl">{deal.title}</h3>
                  {deal.description && (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">{deal.description}</p>
                  )}
                  {deal.bannerText && (
                    <p className="mt-3 font-black text-2xl text-[var(--accent)]">{deal.bannerText}</p>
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
            subtitle="From daily steals to end-of-week clearance — there's always a reason to come back."
            align="center"
            className="mb-8"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEAL_TYPES.map(({ icon: Icon, label, description, color, bg }) => (
              <div key={label} className={`rounded-[var(--radius-lg)] border p-5 flex flex-col gap-3 ${bg}`}>
                <Icon size={24} className={color} aria-hidden />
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
              { icon: Star,       stat: "40–70%",         label: "Off retail prices every day" },
              { icon: ShoppingBag, stat: "New Daily",      label: "Fresh inventory added constantly" },
              { icon: Bell,       stat: "No Membership",  label: "Open to everyone — no fees" },
            ].map(({ icon: Icon, stat, label }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <Icon size={28} className="text-[var(--yellow-400)]" aria-hidden />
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
              {clearance.map((p) => (
                <ProductCard key={p.id} product={p as unknown as ProductCardData} />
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

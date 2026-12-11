import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getCachedPublicPallets } from "@/lib/cached";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SavingsBadge } from "@/components/brand/savings-badge";
import Link from "next/link";
import { Package, ArrowRight, ClipboardList, BadgeDollarSign, Users, Bell, type LucideIcon } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { PalletNotifyForm } from "@/components/pallets/pallet-notify-form";

export const metadata: Metadata = {
  title: "Pallet Sales",
  description:
    "Wholesale pallet lots from Home Depot, Costco, Target, Amazon and many more — 50% to 80% off retail. New inventory arrives every week.",
};

export default async function PalletsPage() {
  "use cache";
  cacheLife("minutes");
  cacheTag("pallets");
  const pallets = await getCachedPublicPallets();

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white/80">
              <Package size={12} aria-hidden /> Wholesale Lots
            </span>
            {pallets.length === 0 ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--red-600)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white animate-pulse">
                Coming Soon
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
                {pallets.length} Active {pallets.length === 1 ? "Lot" : "Lots"}
              </span>
            )}
          </div>
          <h1 className="mt-4 font-display text-4xl font-black text-white sm:text-5xl">
            Pallet Sales
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-white/70 text-lg">
            Buy in bulk from Home Depot, Costco, Target, Amazon and many more —
            50% to 80% off retail. New inventory arrives every week.
          </p>
        </div>
      </div>

      {/* How pallets work */}
      <div className="bg-[var(--muted)] border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            {([
              { icon: ClipboardList, title: "Full Manifest", text: "Every pallet comes with a detailed itemized list of all products." },
              { icon: BadgeDollarSign, title: "Deep Discounts", text: "Save 50% to 80% off retail. The more you buy, the more you save." },
              { icon: Users, title: "No License Required", text: "Open to everyone — individuals, resellers, and businesses." },
            ] as { icon: LucideIcon; title: string; text: string }[]).map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3">
                <Icon size={22} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                <div>
                  <p className="font-bold text-[var(--foreground)]">{title}</p>
                  <p className="text-[var(--muted-foreground)]">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pallet listing */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        {pallets.length === 0 ? (
          <div>
            {/* Coming Soon hero card */}
            <div className="rounded-[var(--radius-xl)] bg-[var(--navy-900)] overflow-hidden">
              <div className="p-10 sm:p-16 text-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--red-600)] px-5 py-2 text-sm font-bold uppercase tracking-widest text-white mb-8">
                  Coming Soon
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-black text-white">
                  Pallet Sales Launching Soon
                </h2>
                <p className="mt-5 text-white/60 text-lg max-w-xl mx-auto leading-relaxed">
                  New inventory arrives every week. Be the first to know when pallets go on sale.
                </p>

                {/* Discount + Retailers — side by side */}
                <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-2xl mx-auto">
                  {/* Discount badge */}
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-8 py-8 text-left">
                    <p className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">Wholesale savings</p>
                    <p className="font-display font-black text-white leading-none" style={{ fontSize: "clamp(2.5rem,6vw,4rem)" }}>
                      50% to 80<span className="text-[var(--red-500)]">%</span>
                    </p>
                    <p className="text-sm text-white/50 mt-2">off original retail price</p>
                  </div>

                  {/* Retailers */}
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-8 py-8 text-left">
                    <p className="text-xs font-semibold uppercase tracking-widest text-white/35 mb-4">Sourced from major retailers</p>
                    <div className="flex flex-col gap-2">
                      {["Home Depot", "Costco", "Target", "Amazon"].map((r) => (
                        <span key={r} className="text-sm font-bold tracking-wide text-white/60">{r}</span>
                      ))}
                      <span className="text-sm font-bold tracking-wide text-[var(--red-400)]">& Many More</span>
                    </div>
                  </div>
                </div>

                {/* Info pills */}
                <div className="mt-10 flex flex-wrap justify-center gap-3">
                  {[
                    "New inventory every week",
                    "Full manifests provided",
                    "No license required",
                    "Open to everyone",
                  ].map((item) => (
                    <span key={item} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white/60 font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--red-500)]" aria-hidden />
                      {item}
                    </span>
                  ))}
                </div>

                <div className="mt-12 flex flex-wrap justify-center gap-4">
                  <Button variant="primary" size="lg" asChild>
                    <Link href="/contact">Get Notified <ArrowRight size={16} aria-hidden /></Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-white/30 text-white hover:bg-white/10 hover:text-white hover:border-white/50"
                    asChild
                  >
                    <Link href="/contact">Contact Pallet Sales</Link>
                  </Button>
                </div>
              </div>
            </div>

            {/* How it works strip */}
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { icon: ClipboardList, title: "Full Manifest Included", text: "Every pallet comes with a detailed itemized list of all products inside." },
                { icon: BadgeDollarSign, title: "50% to 80% Off Retail", text: "Deep wholesale pricing. The more you buy, the more you save." },
                { icon: Users, title: "No License Required", text: "Open to everyone — individuals, resellers, and businesses alike." },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-5 flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10">
                    <Icon size={18} className="text-[var(--accent)]" aria-hidden />
                  </div>
                  <div>
                    <p className="font-bold text-[var(--foreground)]">{title}</p>
                    <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pallets.map((pallet) => {
              const isAvailable = pallet.status === "AVAILABLE";
              return (
                <article
                  key={pallet.id}
                  className="flex flex-col rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] overflow-hidden"
                >
                  <div className="bg-[var(--navy-900)] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono text-white/50">{pallet.palletId}</span>
                        <h2 className="mt-0.5 font-bold text-white leading-tight">{pallet.title}</h2>
                      </div>
                      <Badge
                        variant={isAvailable ? "success" : "warning"}
                        size="sm"
                        className="shrink-0"
                      >
                        {isAvailable ? "Available" : "Reserved"}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 p-4 flex-1">
                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-[var(--muted-foreground)]">Units</p>
                        <p className="font-bold">{pallet.unitCount}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--muted-foreground)]">Total Retail</p>
                        <p className="font-bold">
                          {pallet.totalRetail != null ? formatPrice(pallet.totalRetail) : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--muted-foreground)]">A1LB Price</p>
                        <p className="font-black text-[var(--accent)] text-lg">
                          {pallet.a1Price != null ? formatPrice(pallet.a1Price) : "Call for price"}
                        </p>
                      </div>
                      <div className="flex items-end">
                        {pallet.totalRetail != null && pallet.a1Price != null && (
                          <SavingsBadge retail={pallet.totalRetail} a1={pallet.a1Price} />
                        )}
                      </div>
                    </div>

                    {pallet.theme && (
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Category: {pallet.theme}
                      </p>
                    )}
                    {pallet.notes && (
                      <p className="text-xs text-[var(--muted-foreground)] line-clamp-2">{pallet.notes}</p>
                    )}
                  </div>

                  <div className="border-t border-[var(--border)] p-4">
                    <Button
                      variant={isAvailable ? "primary" : "outline"}
                      size="md"
                      className="w-full"
                      asChild
                    >
                      <Link href="/contact">
                        {isAvailable ? "Contact Pallet Sales" : "Join Waitlist"}
                        <ArrowRight size={15} aria-hidden />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Notify-me CTA */}
        <div className="mt-12 rounded-[var(--radius-xl)] border-2 border-[var(--navy-200)] bg-white p-8">
          <div className="flex items-center gap-3 mb-2">
            <Bell size={22} className="text-[var(--navy-700)]" aria-hidden />
            <h3 className="font-display text-2xl font-black">Get Notified When Pallets Drop</h3>
          </div>
          <p className="mb-6 text-[var(--muted-foreground)]">
            Leave your info and we&apos;ll contact you as soon as new pallet lots are available. No spam — just inventory alerts.
          </p>
          <PalletNotifyForm />
          <p className="mt-4 text-center text-sm text-[var(--muted-foreground)]">
            Or call us directly: <a href="tel:3342397069" className="font-medium text-[var(--navy-700)] hover:underline">(334) 239-7069</a>
          </p>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SavingsBadge } from "@/components/brand/savings-badge";
import Link from "next/link";
import { Package, ArrowRight, ClipboardList, BadgeDollarSign, Users, type LucideIcon } from "lucide-react";
import { formatPrice } from "@/lib/utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Pallet Sales",
  description:
    "Buy pallets of merchandise from major retailers at wholesale prices. Full manifests available.",
};

export default async function PalletsPage() {
  const pallets = await prisma.pallet
    .findMany({
      where: { status: { in: ["AVAILABLE", "RESERVED"] } },
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white/80">
            <Package size={12} aria-hidden /> Wholesale Lots
          </span>
          <h1 className="mt-4 font-display text-4xl font-black text-white sm:text-5xl">
            Pallet Sales
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-white/70 text-lg">
            Buy in bulk from major retailers — Amazon, Target, Walmart and more.
            Full manifests showing all items are provided.
          </p>
        </div>
      </div>

      {/* How pallets work */}
      <div className="bg-[var(--muted)] border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            {([
              { icon: ClipboardList, title: "Full Manifest", text: "Every pallet comes with a detailed itemized list of all products." },
              { icon: BadgeDollarSign, title: "Deep Discounts", text: "Save 40–70% off retail. The more you buy, the more you save." },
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
          <div className="py-20 text-center">
            <p className="text-[var(--muted-foreground)] text-lg">
              No pallets currently available online.
            </p>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              New pallets arrive frequently. Contact us to get notified!
            </p>
            <Button variant="primary" size="md" className="mt-6" asChild>
              <Link href="/contact">Contact Us</Link>
            </Button>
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
                        <p className="text-xs text-[var(--muted-foreground)]">A1 Price</p>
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
                        {isAvailable ? "Inquire About This Pallet" : "Join Waitlist"}
                        <ArrowRight size={15} aria-hidden />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* CTA */}
        <div className="mt-12 rounded-[var(--radius-xl)] bg-[var(--muted)] p-8 text-center">
          <h3 className="font-display text-2xl font-black">Want to Be Notified of New Pallets?</h3>
          <p className="mt-2 text-[var(--muted-foreground)]">
            Drop us a message and we&apos;ll let you know when new inventory arrives.
          </p>
          <Button variant="primary" size="lg" className="mt-5" asChild>
            <Link href="/contact">Get Notified</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { MapPin, Clock, Package, Star } from "lucide-react";

export const instant = false;

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about A1 Liquidation & Bargain Outlet — your local destination for big savings in Montgomery, AL.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="bg-[var(--navy-900)] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <h1 className="font-display text-4xl font-black text-white sm:text-5xl">
            About A1 Liquidation
          </h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl mx-auto">
            We believe everyone deserves access to quality products at prices that
            don&apos;t break the bank.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-14 space-y-14">
        {/* Mission */}
        <section>
          <h2 className="font-display text-3xl font-black mb-4">Our Mission</h2>
          <div className="prose prose-lg text-[var(--muted-foreground)] leading-relaxed">
            <p>
              A1 Liquidation &amp; Bargain Outlet is a locally owned discount store
              in Montgomery, Alabama. We source merchandise directly from major
              national retailers — including Home Depot, Costco, Target, and Amazon — and pass
              the savings directly to you.
            </p>
            <p className="mt-4">
              Our inventory includes fresh stock, overstock, open-box, and customer-return items
              from categories like home goods, electronics, appliances,
              toys, garden &amp; outdoor, and more. Everything is priced at a fraction of what you&apos;d
              pay at the original retailer.
            </p>
            <p className="mt-4">
              Our tagline says it all: <strong>Shop More. Spend Less. Save Plenty.</strong>
            </p>
          </div>
        </section>

        {/* What we sell */}
        <section>
          <h2 className="font-display text-3xl font-black mb-6">What We Sell</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { icon: Package,  title: "Individual Products",  text: "Browse our floor for individual items priced to sell." },
              { icon: Star,     title: "New Arrivals Every Tuesday",   text: "Fresh inventory arrives every Tuesday — there's always something new to discover." },
              { icon: MapPin,   title: "Pallet Sales",         text: "Buy full pallets for resale or personal use at wholesale prices." },
              { icon: Clock,    title: "Bin Sales",            text: "Three price-range bins — $0–$5, $5–$10, and $10–$15. Dig in and find great deals, every item clearly marked." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4">
                <div className="shrink-0 rounded bg-[var(--accent)]/10 p-2 h-fit">
                  <Icon size={18} className="text-[var(--accent)]" aria-hidden />
                </div>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] mt-0.5">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Disclaimer */}
        <section className="rounded-[var(--radius-lg)] bg-[var(--muted)] p-6">
          <h3 className="font-bold mb-2">A Note on Inventory</h3>
          <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
            Inventory changes daily. Products shown on this website may not always
            reflect current in-store availability. We do our best to keep the site
            updated, but we recommend calling ahead or visiting the store for the
            most accurate inventory information. Items are sold as-is; conditions
            are described in good faith.
          </p>
        </section>

        {/* CTA */}
        <div className="text-center">
          <h3 className="font-display text-2xl font-black">Ready to Save?</h3>
          <p className="mt-2 text-[var(--muted-foreground)]">
            Come visit us at 2807 Lower Wetumpka Rd, Montgomery, AL 36110.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="lg" asChild>
              <Link href="/visit">Get Directions</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/shop">Browse Products</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/policies/terms" },
  title: "Terms & Conditions | A1 Liquidation & Bargain Outlet",
  description: "Terms and Conditions for shopping at A1 Liquidation & Bargain Outlet.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">Legal</p>
          <h1 className="font-display text-3xl font-black text-white sm:text-4xl">Terms &amp; Conditions</h1>
          <p className="mt-2 text-sm text-white/50">Last updated: December 2026</p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
        <div className="space-y-10 text-[var(--foreground)]">

          {/* Return Policy — highlighted */}
          <div className="rounded-xl border-2 border-[var(--red-600)]/40 bg-[var(--red-600)]/5 p-6">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={16} className="shrink-0 text-[var(--red-600)]" aria-hidden />
              <h2 className="font-display text-lg font-black text-[var(--red-600)]">Return &amp; Exchange Policy</h2>
            </div>
            <ul className="space-y-2 text-sm font-medium text-[var(--red-600)]/90">
              <li>• <strong>No returns or exchanges</strong> on any items.</li>
              <li>• Exchanges may be considered <strong>on manager approval only</strong>.</li>
              <li>• All sales are <strong>final</strong>.</li>
              <li>• Items are sold <strong>as-is</strong> — please inspect before purchasing.</li>
            </ul>
            <p className="mt-3 text-xs text-[var(--red-600)]/90">
              See the full <Link href="/policies/refund-cancellation" className="font-semibold underline">Refund &amp; Cancellation Policy</Link>.
            </p>
          </div>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">1. General</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              By shopping at A1 Liquidation &amp; Bargain Outlet — in-store or online — you agree to these Terms &amp; Conditions. We reserve the right to update these terms at any time without prior notice.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">2. All Sales Final</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              All items are sold as-is. A1 Liquidation &amp; Bargain Outlet is a liquidation and discount store. Products may be open-box, overstock, or customer returns. We do not guarantee the original retail packaging or completeness of items. Please inspect all items before purchase.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">3. Payments</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              All payments are processed <strong>in-store only</strong>. We accept cash, debit, and all major credit cards at the register. No online payment is accepted at this time.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">4. Product Reservations</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Online reservations are free and hold an item for <strong>24 hours</strong>. If the item is not picked up and paid for within 24 hours, the reservation is automatically cancelled and the item becomes available to other customers. Extensions may be granted at management's discretion for non-top-selling items.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">5. Pricing</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Prices are set at the time of purchase. Online prices are for reference only and may differ from in-store pricing. We reserve the right to change prices at any time without notice. Bin sale pricing applies to select items only.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">6. Inventory</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Inventory changes weekly. Products displayed on this website may not reflect current in-store availability. We cannot guarantee that any specific item will be in stock at the time of your visit.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">7. Limitation of Liability</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              A1 Liquidation &amp; Bargain Outlet is not liable for any damages arising from the use or inability to use products purchased in-store. All products are sold without warranty unless otherwise stated.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">8. Contact Us</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              For any questions regarding these Terms &amp; Conditions:
            </p>
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)] space-y-1">
              <p className="font-semibold text-[var(--foreground)]">A1 Liquidation &amp; Bargain Outlet</p>
              <p>2807 Lower Wetumpka Rd, Montgomery, AL 36110</p>
              <p>
                Email:{" "}
                <a href="mailto:info@a1liquadationusa.com" className="text-[var(--red-600)]">
                  info@a1liquadationusa.com
                </a>
              </p>
              <p>Phone: (334) 239-7069</p>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}

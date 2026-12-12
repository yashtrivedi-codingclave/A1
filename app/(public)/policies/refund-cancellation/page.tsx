import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { BUSINESS, LEGAL_LINKS } from "@/lib/legal";

export const metadata: Metadata = {
  alternates: { canonical: "/policies/refund-cancellation" },
  title: "Refund & Cancellation Policy | A1 Liquidation & Bargain Outlet",
  description: "Refund, return, exchange and reservation cancellation policy for A1 Liquidation & Bargain Outlet.",
};

export default function RefundCancellationPage() {
  return (
    <LegalPage
      title="Refund & Cancellation Policy"
      current={LEGAL_LINKS.refund}
      intro="Please read this policy before you buy or reserve an item. It explains our refund, return and exchange rules and how reservations and pallet purchases can be cancelled."
    >
      <div className="rounded-xl border-2 border-[var(--red-600)]/40 bg-[var(--red-600)]/5 p-6">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle size={16} className="shrink-0 text-[var(--red-600)]" aria-hidden />
          <h2 className="font-display text-lg font-black text-[var(--red-600)]">The short version</h2>
        </div>
        <ul className="space-y-2 text-sm font-medium text-[var(--red-600)]/90">
          <li>• All sales are <strong>final</strong>. No refunds or returns.</li>
          <li>• Exchanges are considered <strong>on manager approval only</strong>.</li>
          <li>• Items are sold <strong>as-is</strong>. Please inspect before you pay.</li>
          <li>• Online reservations are <strong>free</strong> and can be cancelled at any time before pickup.</li>
        </ul>
      </div>

      <LegalSection title="1. Refunds & Returns">
        <p>
          {BUSINESS.name} is a liquidation and discount store. Our products may be open-box, overstock, shelf pulls or customer returns, which is why prices are far below retail. For that reason, <strong>we do not offer refunds or returns</strong> on items purchased in-store.
        </p>
        <p>Please test and inspect every item, count the pieces and check for missing parts before you pay at the register.</p>
      </LegalSection>

      <LegalSection title="2. Exchanges">
        <p>Exchanges are not guaranteed. A manager may approve an exchange at their sole discretion, usually only when:</p>
        <ul>
          <li>you bring the item back with your receipt on the same day or within a time the manager allows,</li>
          <li>the item is in the same condition as when you bought it, with all parts included, and</li>
          <li>the item was not clearly marked as final sale, bin sale or &ldquo;as-is, no exchange&rdquo;.</li>
        </ul>
        <p>Approved exchanges are made for another item of equal or lesser value. Any difference is paid in store. No cash is returned.</p>
      </LegalSection>

      <LegalSection title="3. Billing Errors">
        <p>
          If you were charged twice or charged the wrong amount at the register, contact us with your receipt as soon as possible. We will correct a verified billing error by refunding the difference to the original payment method.
        </p>
      </LegalSection>

      <LegalSection title="4. Online Reservations & Cancellation">
        <p>
          Reserving an item on our website is free and no payment is taken online. All payments are made in store at pickup.
        </p>
        <ul>
          <li>A reservation holds the item for <strong>24 hours</strong>.</li>
          <li>You can cancel at any time before pickup by calling <strong>{BUSINESS.phone}</strong> or emailing <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> with your name and the item reserved.</li>
          <li>If the item is not picked up and paid for within 24 hours, the reservation is cancelled automatically and the item goes back on sale.</li>
          <li>Because nothing is paid online, there is nothing to refund when a reservation is cancelled or expires.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Pallet Sales">
        <p>
          Pallets and bulk lots are sold <strong>as-is, where-is</strong> and are final. Contents, condition and quantities can vary and are not guaranteed. Pallet purchases cannot be refunded, returned or exchanged. Joining a pallet alert list is free and you can ask us to remove you at any time.
        </p>
      </LegalSection>

      <LegalSection title="6. Items We Cannot Take Back">
        <ul>
          <li>Clearance, bin-sale and marked final-sale items</li>
          <li>Items that have been used, assembled, installed or damaged after purchase</li>
          <li>Opened consumables, personal-care items and anything with a broken safety seal</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Changes to This Policy">
        <p>
          We may update this policy from time to time. The version in force is the one on this page on the day of your purchase. See also our{" "}
          <Link href={LEGAL_LINKS.terms}>Terms &amp; Conditions</Link> and <Link href={LEGAL_LINKS.privacy}>Privacy Policy</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

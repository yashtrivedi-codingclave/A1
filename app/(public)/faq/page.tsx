import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { SectionHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getCachedFaqs } from "@/lib/cached";
import { JsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "FAQ: Reservations, Pallets, Returns & Store Hours",
  description: "Answers to common questions about A1 Liquidation & Bargain Outlet in Montgomery, AL: how reservations work, pallet sales, payment, returns and store hours.",
  alternates: { canonical: "/faq" },
};

export default async function FAQPage() {
  "use cache";
  cacheLife("hours");
  const faqs = await getCachedFaqs();

  const faqSchema = faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map((f) => ({
      "@type": "Question",
      "name": f.question,
      "acceptedAnswer": { "@type": "Answer", "text": f.answer },
    })),
  } : null;

  return (
    <div className="min-h-screen">
      {faqSchema && (
        <JsonLd data={faqSchema} />
      )}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <h1 className="font-display text-4xl font-black text-white sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-3 text-white/70 text-lg">Everything you need to know before you visit.</p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
        {faqs.length === 0 ? (
          <p className="text-center text-[var(--muted-foreground)]">No FAQs available yet.</p>
        ) : (
          <dl className="divide-y divide-[var(--border)]">
            {faqs.map((faq) => (
              <div key={faq.id} className="py-6">
                <dt className="font-bold text-lg text-[var(--foreground)]">{faq.question}</dt>
                <dd className="mt-2 text-[var(--muted-foreground)] leading-relaxed">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-12 rounded-[var(--radius-lg)] bg-[var(--muted)] p-6 text-center">
          <p className="text-[var(--muted-foreground)]">Still have questions?</p>
          <Button variant="primary" size="md" className="mt-4" asChild>
            <Link href="/contact">Contact Us</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

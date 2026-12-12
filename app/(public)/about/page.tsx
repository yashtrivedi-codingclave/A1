import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { MapPin, Clock, Package, Star } from "lucide-react";
import { cacheLife } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCachedBusinessHours } from "@/lib/cached";
import { ABOUT_PAGE_TITLE, parseAboutContent } from "@/lib/about-content";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function fmt12(time: string) {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return m === 0 ? `${hour} ${ampm}` : `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

async function getAboutPage() {
  "use cache";
  cacheLife("hours");
  return prisma.page.findUnique({ where: { slug: "about" } }).catch(() => null);
}

async function getBusinessHours() {
  return getCachedBusinessHours();
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await getAboutPage();
  return {
    title: page?.seoTitle || "About Us",
    description: page?.seoDesc || "Learn about A1 Liquidation & Bargain Outlet — your local destination for big savings in Montgomery, AL.",
    alternates: { canonical: "/about" },
  };
}

export default async function AboutPage() {
  const [page, dbHours] = await Promise.all([getAboutPage(), getBusinessHours()]);
  const content = parseAboutContent(page?.richText);
  const storyParagraphs = content.story.split(/\n\s*\n/).filter(Boolean);

  return (
    <div className="min-h-screen">
      <div className="bg-[var(--navy-900)] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <h1 className="font-display text-4xl font-black text-white sm:text-5xl">
            {page?.title || ABOUT_PAGE_TITLE}
          </h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl mx-auto">{content.intro}</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-14 space-y-14">
        <section>
          <h2 className="font-display text-3xl font-black mb-4">Our Mission</h2>
          <div className="prose prose-lg text-[var(--muted-foreground)] leading-relaxed">
            {storyParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {content.tagline && <p className="mt-4"><strong>{content.tagline}</strong></p>}
          </div>
        </section>

        <section>
          <h2 className="font-display text-3xl font-black mb-6">What We Sell</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { icon: Package, title: "Individual Products", text: "Browse our floor for individual items to buy." },
              { icon: Star, title: "New Arrivals Every Week", text: "Fresh inventory arrives every week from Home Depot, Costco, Target & Amazon and many more." },
              { icon: MapPin, title: "Pallet Sales", text: "Buy full pallets for resale or personal use at wholesale prices." },
              { icon: Clock, title: "Bin Sales", text: "Three price-range bins — $0–$5, $5–$10, and $10–$15. Dig in and find great deals." },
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

        {content.teamText && (
          <section>
            <h2 className="font-display text-3xl font-black mb-4">{content.teamHeading}</h2>
            <p className="whitespace-pre-line text-[var(--muted-foreground)] leading-relaxed">{content.teamText}</p>
          </section>
        )}

        <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-6">
          <h2 className="font-display text-2xl font-black mb-4">Store Hours</h2>
          {dbHours.length > 0 ? (
            <ul className="space-y-1.5">
              {dbHours.map((h: { dayOfWeek: number; isClosed: boolean; openTime: string | null; closeTime: string | null }) => (
                <li key={h.dayOfWeek} className="flex justify-between text-sm">
                  <span className="font-medium">{DAY_NAMES[h.dayOfWeek]}</span>
                  <span className={h.isClosed ? "text-[var(--red-600)]" : "text-[var(--muted-foreground)]"}>
                    {h.isClosed
                      ? "Closed"
                      : h.openTime && h.closeTime
                      ? `${fmt12(h.openTime)} – ${fmt12(h.closeTime)}`
                      : "Open"}
                  </span>
                </li>
              ))}
            </ul>
          ) : content.storeHours ? (
            <p className="whitespace-pre-line text-sm text-[var(--muted-foreground)] leading-relaxed">{content.storeHours}</p>
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">Call us at (334) 239-7069 for current hours.</p>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] bg-[var(--muted)] p-6">
          <h3 className="font-bold mb-2">A Note on Inventory</h3>
          <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{content.inventoryNote}</p>
        </section>

        <div className="text-center">
          <h3 className="font-display text-2xl font-black">Ready to Save?</h3>
          <p className="mt-2 text-[var(--muted-foreground)]">Come visit us at {content.address}.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="lg" asChild><Link href="/visit">Get Directions</Link></Button>
            <Button variant="outline" size="lg" asChild><Link href="/shop">Browse Products</Link></Button>
          </div>
        </div>
      </div>
    </div>
  );
}

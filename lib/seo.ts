import { BUSINESS } from "@/lib/legal";

/**
 * SEO + GEO (generative engine optimisation) helpers: canonical site URL,
 * schema.org JSON-LD builders and verification-token cleanup.
 * Pure functions only, so they are easy to unit test.
 */

export const SITE_NAME = BUSINESS.name;
export const SITE_TAGLINE = "Shop More. Spend Less. Save Plenty.";
export const SITE_DESCRIPTION =
  "A1 Liquidation & Bargain Outlet in Montgomery, AL sells overstock, open-box and clearance household goods, electronics, tools and more at deep discounts, plus wholesale pallets. Reserve online, pay in store.";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://a1liquidation.com").replace(/\/+$/, "");

export const STORE_ADDRESS = {
  streetAddress: "2807 Lower Wetumpka Rd",
  addressLocality: "Montgomery",
  addressRegion: "AL",
  postalCode: "36110",
  addressCountry: "US",
} as const;

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Trim to a search-snippet friendly length without cutting words in half. */
export function truncate(text: string | null | undefined, max = 155): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:!-]+$/, "")}…`;
}

/** Safe to inline in a <script type="application/ld+json"> tag. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/**
 * Accepts either the bare Search Console token or the full
 * `<meta name="google-site-verification" content="...">` tag and returns just the token.
 */
export function extractVerificationToken(input: string | null | undefined): string | null {
  const value = (input ?? "").trim();
  if (!value) return null;
  const fromTag = value.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
  const token = (fromTag ?? value).trim();
  return /^[A-Za-z0-9_-]{10,128}$/.test(token) ? token : null;
}

// ─── JSON-LD builders ────────────────────────────────────────────────────────

export interface HoursRow {
  dayOfWeek: number; // 0 = Sunday
  openTime: string | null;
  closeTime: string | null;
  isClosed: boolean;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export function openingHoursSpecification(rows: HoursRow[]) {
  return rows
    .filter((row) => !row.isClosed && row.openTime && row.closeTime)
    .map((row) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: DAY_NAMES[row.dayOfWeek],
      opens: row.openTime,
      closes: row.closeTime,
    }));
}

export function storeJsonLd(input: {
  phone?: string | null;
  email?: string | null;
  logo?: string | null;
  image?: string | null;
  sameAs?: Array<string | null | undefined>;
  hours?: HoursRow[];
  rating?: { value: number; count: number } | null;
}) {
  const sameAs = (input.sameAs ?? []).filter((url): url is string => Boolean(url && /^https?:\/\//i.test(url)));
  const hours = input.hours ? openingHoursSpecification(input.hours) : [];
  return {
    "@context": "https://schema.org",
    "@type": ["Store", "LocalBusiness"],
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    alternateName: ["A1 Liquidation", "A1LB", "A1 Bargain Outlet"],
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    ...(input.phone ? { telephone: input.phone } : {}),
    ...(input.email ? { email: input.email } : {}),
    ...(input.logo ? { logo: input.logo } : {}),
    ...(input.image ? { image: input.image } : {}),
    priceRange: "$",
    currenciesAccepted: "USD",
    paymentAccepted: "Cash, Credit Card, Debit Card",
    address: { "@type": "PostalAddress", ...STORE_ADDRESS },
    areaServed: ["Montgomery, AL", "Prattville, AL", "Millbrook, AL", "Wetumpka, AL", "Alabama"],
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${BUSINESS.name} ${BUSINESS.address}`)}`,
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(input.rating && input.rating.count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: input.rating.value.toFixed(1), reviewCount: input.rating.count } }
      : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    inLanguage: "en-US",
    publisher: { "@id": `${SITE_URL}/#store` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function itemListJsonLd(name: string, items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(item.path),
      name: item.name,
    })),
  };
}

const CONDITION_MAP: Array<[RegExp, string]> = [
  [/new|sealed/i, "https://schema.org/NewCondition"],
  [/refurb/i, "https://schema.org/RefurbishedCondition"],
  [/open|used|like|good|fair|damaged|salvage|as-is/i, "https://schema.org/UsedCondition"],
];

export function schemaCondition(condition: string | null | undefined): string | undefined {
  if (!condition) return undefined;
  // "Like New" should be Used, not New.
  if (/like\s*new|open/i.test(condition)) return "https://schema.org/UsedCondition";
  return CONDITION_MAP.find(([pattern]) => pattern.test(condition))?.[1];
}

export function productJsonLd(input: {
  slug: string;
  title: string;
  description?: string | null;
  images: string[];
  sku?: string | null;
  brand?: string | null;
  model?: string | null;
  upc?: string | null;
  condition?: string | null;
  price: number;
  retailPrice?: number | null;
  qty: number;
  category?: string | null;
  reviews?: Array<{ author: string; rating: number; body: string; createdAt: Date }>;
}) {
  const url = absoluteUrl(`/shop/${input.slug}`);
  const reviewCount = input.reviews?.length ?? 0;
  const average = reviewCount ? input.reviews!.reduce((sum, review) => sum + review.rating, 0) / reviewCount : 0;
  const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: input.title,
    description: truncate(input.description, 500) || `${input.title} at ${SITE_NAME}, Montgomery, AL.`,
    url,
    ...(input.images.length ? { image: input.images } : {}),
    ...(input.sku ? { sku: input.sku } : {}),
    ...(input.brand ? { brand: { "@type": "Brand", name: input.brand } } : {}),
    ...(input.model ? { mpn: input.model, model: input.model } : {}),
    ...(input.upc && /^\d{8,14}$/.test(input.upc) ? { gtin: input.upc } : {}),
    ...(input.category ? { category: input.category } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "USD",
      price: input.price.toFixed(2),
      priceValidUntil: validUntil,
      availability: input.qty > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      ...(schemaCondition(input.condition) ? { itemCondition: schemaCondition(input.condition) } : {}),
      seller: { "@id": `${SITE_URL}/#store` },
      availableAtOrFrom: { "@type": "Place", address: { "@type": "PostalAddress", ...STORE_ADDRESS } },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "US",
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
        url: absoluteUrl("/policies/refund-cancellation"),
      },
    },
    ...(reviewCount
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: average.toFixed(1), reviewCount },
          review: input.reviews!.slice(0, 10).map((review) => ({
            "@type": "Review",
            author: { "@type": "Person", name: review.author },
            datePublished: review.createdAt.toISOString().slice(0, 10),
            reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
            reviewBody: review.body,
          })),
        }
      : {}),
  };
}

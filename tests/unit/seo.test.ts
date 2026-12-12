import { describe, expect, it } from "vitest";
import {
  SITE_URL,
  absoluteUrl,
  breadcrumbJsonLd,
  extractVerificationToken,
  faqJsonLd,
  jsonLdString,
  openingHoursSpecification,
  productJsonLd,
  schemaCondition,
  storeJsonLd,
  truncate,
  websiteJsonLd,
} from "@/lib/seo";

describe("absoluteUrl", () => {
  it("builds absolute URLs from paths", () => {
    expect(absoluteUrl("/shop")).toBe(`${SITE_URL}/shop`);
    expect(absoluteUrl("shop")).toBe(`${SITE_URL}/shop`);
    expect(absoluteUrl()).toBe(`${SITE_URL}/`);
    expect(absoluteUrl("https://example.com/a")).toBe("https://example.com/a");
  });

  it("has no trailing slash on the site URL", () => {
    expect(SITE_URL.endsWith("/")).toBe(false);
  });
});

describe("truncate", () => {
  it("keeps short text and collapses whitespace", () => {
    expect(truncate("  hello \n  world ")).toBe("hello world");
    expect(truncate(null)).toBe("");
  });

  it("cuts long text on a word boundary within the limit", () => {
    const out = truncate("word ".repeat(80), 60);
    expect(out.length).toBeLessThanOrEqual(60);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/wor…$/);
  });
});

describe("jsonLdString", () => {
  it("cannot break out of a script tag", () => {
    const out = jsonLdString({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("extractVerificationToken", () => {
  const token = "abcDEF123_-xyzABC456";
  it("accepts a bare token or the whole meta tag", () => {
    expect(extractVerificationToken(token)).toBe(token);
    expect(extractVerificationToken(`<meta name="google-site-verification" content="${token}" />`)).toBe(token);
    expect(extractVerificationToken(`  <meta content='${token}' name="msvalidate.01">  `)).toBe(token);
  });

  it.each([null, undefined, "", "short", "has spaces in it 12345", '"><script>alert(1)</script>'])("rejects %j", (input) => {
    expect(extractVerificationToken(input)).toBeNull();
  });
});

describe("schemaCondition", () => {
  it.each([
    ["New", "NewCondition"],
    ["Sealed", "NewCondition"],
    ["Open Box", "UsedCondition"],
    ["Like New", "UsedCondition"],
    ["Refurbished", "RefurbishedCondition"],
    ["Customer Return", undefined],
  ])("%s -> %s", (input, expected) => {
    expect(schemaCondition(input)).toBe(expected ? `https://schema.org/${expected}` : undefined);
  });
  it("handles missing input", () => {
    expect(schemaCondition(null)).toBeUndefined();
  });
});

describe("structured data builders", () => {
  it("lists opening hours only for open days", () => {
    const spec = openingHoursSpecification([
      { dayOfWeek: 1, openTime: "09:00", closeTime: "18:00", isClosed: false },
      { dayOfWeek: 0, openTime: null, closeTime: null, isClosed: true },
    ]);
    expect(spec).toEqual([{ "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "09:00", closes: "18:00" }]);
  });

  it("store: never claims a rating unless reviews are supplied, and drops non-URL sameAs", () => {
    const plain = storeJsonLd({ sameAs: ["https://facebook.com/x", "javascript:alert(1)", null] });
    expect(plain).not.toHaveProperty("aggregateRating");
    expect(plain.sameAs).toEqual(["https://facebook.com/x"]);
    expect(plain["@type"]).toContain("Store");
    expect(plain.address.addressCountry).toBe("US");

    const rated = storeJsonLd({ rating: { value: 4.666, count: 3 } });
    expect(rated.aggregateRating).toMatchObject({ ratingValue: "4.7", reviewCount: 3 });
    expect(storeJsonLd({ rating: { value: 5, count: 0 } })).not.toHaveProperty("aggregateRating");
  });

  it("website: exposes a sitelinks search box", () => {
    const site = websiteJsonLd();
    expect(site.potentialAction.target.urlTemplate).toBe(`${SITE_URL}/shop?q={search_term_string}`);
  });

  it("breadcrumbs: positions start at 1 with absolute URLs", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
    ]);
    expect(crumbs.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(crumbs.itemListElement[1].item).toBe(`${SITE_URL}/shop`);
  });

  it("faq: maps questions to answers", () => {
    const faq = faqJsonLd([{ question: "Do you ship?", answer: "No, pickup only." }]);
    expect(faq.mainEntity[0]).toMatchObject({ "@type": "Question", name: "Do you ship?", acceptedAnswer: { text: "No, pickup only." } });
  });
});

describe("productJsonLd", () => {
  const base = { slug: "drill", title: "Cordless Drill", images: ["https://res.cloudinary.com/x/a.jpg"], price: 24.5, qty: 3 };

  it("builds an in-stock offer with a formatted price", () => {
    const product = productJsonLd({ ...base, sku: "A1-1", brand: "Acme", upc: "012345678905", condition: "New", category: "Tools" });
    expect(product["@type"]).toBe("Product");
    expect(product.url).toBe(`${SITE_URL}/shop/drill`);
    expect(product.offers).toMatchObject({ price: "24.50", priceCurrency: "USD", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition" });
    expect(product).toMatchObject({ sku: "A1-1", gtin: "012345678905", brand: { name: "Acme" }, category: "Tools" });
    expect(product).not.toHaveProperty("aggregateRating");
  });

  it("marks out-of-stock items and drops invalid GTINs", () => {
    const product = productJsonLd({ ...base, qty: 0, upc: "not-a-upc" });
    expect(product.offers.availability).toBe("https://schema.org/OutOfStock");
    expect(product).not.toHaveProperty("gtin");
  });

  it("only adds ratings and reviews from real approved reviews", () => {
    const product = productJsonLd({
      ...base,
      reviews: [
        { author: "Sam", rating: 5, body: "Great", createdAt: new Date("2026-01-02T00:00:00Z") },
        { author: "Ann", rating: 4, body: "Good", createdAt: new Date("2026-01-03T00:00:00Z") },
      ],
    });
    expect(product.aggregateRating).toMatchObject({ ratingValue: "4.5", reviewCount: 2 });
    expect(product.review).toHaveLength(2);
    expect(product.review?.[0].datePublished).toBe("2026-01-02");
  });

  it("falls back to a generated description", () => {
    expect(productJsonLd({ ...base, description: null }).description).toContain("Cordless Drill");
  });
});

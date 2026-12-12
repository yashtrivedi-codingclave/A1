import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  product: { findMany: vi.fn() },
  category: { findMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { STATIC_PAGES } from "@/lib/sitemap-pages";
import { SITE_URL } from "@/lib/seo";

describe("robots.txt", () => {
  const config = robots();
  const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

  it("points to the sitemap and host", () => {
    expect(config.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(config.host).toBe(SITE_URL);
  });

  it("allows everyone but hides admin, api and wishlist", () => {
    const everyone = rules.find((rule) => rule.userAgent === "*");
    expect(everyone?.allow).toBe("/");
    expect(everyone?.disallow).toEqual(expect.arrayContaining(["/admin", "/api/", "/wishlist"]));
  });

  it("explicitly welcomes AI search crawlers", () => {
    const ai = rules.find((rule) => Array.isArray(rule.userAgent));
    expect(ai?.userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot"]));
    expect(ai?.allow).toBe("/");
    expect(ai?.disallow).toEqual(expect.arrayContaining(["/admin"]));
  });

  it("never blocks the whole site", () => {
    for (const rule of rules) {
      const disallow = ([] as string[]).concat(rule.disallow ?? []);
      expect(disallow).not.toContain("/");
    }
  });
});

describe("sitemap.xml", () => {
  beforeEach(() => {
    prismaMock.product.findMany.mockResolvedValue([
      { slug: "drill", updatedAt: new Date("2026-02-01"), images: [{ url: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg" }, { url: "/local/a.jpg" }] },
    ]);
    prismaMock.category.findMany.mockResolvedValue([{ slug: "tools", updatedAt: new Date("2026-01-01") }]);
  });

  it("lists static pages, categories and products with absolute URLs", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    for (const page of STATIC_PAGES) expect(urls).toContain(`${SITE_URL}${page.path}`);
    expect(urls).toContain(`${SITE_URL}/shop?category=tools`);
    expect(urls).toContain(`${SITE_URL}/shop/drill`);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("only attaches Cloudinary images", async () => {
    const product = (await sitemap()).find((entry) => entry.url.endsWith("/shop/drill"));
    expect(product?.images).toEqual(["https://res.cloudinary.com/demo/image/upload/v1/a.jpg"]);
  });

  it("still returns the static pages when the database is down", async () => {
    prismaMock.product.findMany.mockRejectedValue(new Error("db down"));
    prismaMock.category.findMany.mockRejectedValue(new Error("db down"));
    const entries = await sitemap();
    expect(entries).toHaveLength(STATIC_PAGES.length);
  });

  it("keeps the home page at top priority", () => {
    expect(STATIC_PAGES[0]).toMatchObject({ path: "/", priority: 1 });
    expect(STATIC_PAGES.every((page) => page.priority > 0 && page.priority <= 1)).toBe(true);
  });
});

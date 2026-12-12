import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** AI search / answer engines we want citing the store (GEO). Blocking them would remove us from AI answers. */
const AI_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "DuckDuckBot",
];

const PRIVATE_PATHS = ["/admin", "/admin/", "/api/", "/wishlist"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Faceted/sorted/search URLs create near-duplicate pages; keep crawl budget for products.
        disallow: [...PRIVATE_PATHS, "/*?*sort=", "/*?*q="],
      },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

import type { MetadataRoute } from "next";

export type StaticPage = { path: string; changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>; priority: number };

export const STATIC_PAGES: StaticPage[] = [
  { path: "/", changeFrequency: "daily", priority: 1.0 },
  { path: "/shop", changeFrequency: "hourly", priority: 0.9 },
  { path: "/deals", changeFrequency: "daily", priority: 0.8 },
  { path: "/pallets", changeFrequency: "weekly", priority: 0.8 },
  { path: "/visit", changeFrequency: "monthly", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5 },
  { path: "/policies/refund-cancellation", changeFrequency: "yearly", priority: 0.3 },
  { path: "/policies/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/policies/terms", changeFrequency: "yearly", priority: 0.2 },
  { path: "/policies/cookies", changeFrequency: "yearly", priority: 0.2 },
];

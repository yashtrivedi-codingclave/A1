import { z } from "zod";

export const ABOUT_PAGE_TITLE = "About A1 Liquidation";

export const ABOUT_DEFAULT_CONTENT = {
  intro: "We believe everyone deserves access to quality products at prices that don’t break the bank.",
  story: "A1 Liquidation & Bargain Outlet is a locally owned discount store in Montgomery, Alabama. We source merchandise directly from major national retailers — including Home Depot, Costco, Target, and Amazon — and pass the savings directly to you.\n\nOur inventory includes fresh stock, overstock, open-box, and customer-return items from categories like home goods, electronics, appliances, toys, garden & outdoor, and more. Everything is priced at a fraction of what you’d pay at the original retailer.",
  tagline: "Shop More. Spend Less. Save Plenty.",
  teamHeading: "Our Team",
  teamText: "",
  storeHours: "",
  address: "2807 Lower Wetumpka Rd, Montgomery, AL 36110",
  inventoryNote: "Inventory changes weekly. Products shown on this website may not always reflect current in-store availability. We do our best to keep the site updated, but we recommend calling ahead or visiting the store for the most accurate inventory information. Items are sold as-is; conditions are described in good faith.",
};

const aboutContentSchema = z.object({
  intro: z.string().max(1000).optional(),
  story: z.string().max(8000).optional(),
  tagline: z.string().max(300).optional(),
  teamHeading: z.string().max(120).optional(),
  teamText: z.string().max(4000).optional(),
  storeHours: z.string().max(2000).optional(),
  address: z.string().max(300).optional(),
  inventoryNote: z.string().max(2000).optional(),
});

export type AboutContent = typeof ABOUT_DEFAULT_CONTENT;

export function parseAboutContent(value?: string | null): AboutContent {
  if (!value) return ABOUT_DEFAULT_CONTENT;
  try {
    const parsed = aboutContentSchema.safeParse(JSON.parse(value));
    return parsed.success ? { ...ABOUT_DEFAULT_CONTENT, ...parsed.data } : ABOUT_DEFAULT_CONTENT;
  } catch {
    return ABOUT_DEFAULT_CONTENT;
  }
}

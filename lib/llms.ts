import { BUSINESS, LEGAL_LINKS } from "@/lib/legal";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl, type HoursRow } from "@/lib/seo";

/**
 * Builds /llms.txt (short index) and /llms-full.txt (full facts) so AI assistants
 * (ChatGPT, Claude, Perplexity, Gemini, Copilot) can describe and cite the store accurately.
 * Spec: https://llmstxt.org
 */

export interface LlmsData {
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  hours?: HoursRow[];
  categories?: Array<{ name: string; slug: string; description?: string | null }>;
  faqs?: Array<{ question: string; answer: string }>;
  sameAs?: Array<string | null | undefined>;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function to12h(time: string) {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h)) return time;
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}

export function formatHoursLines(rows: HoursRow[] = []): string[] {
  return [...rows]
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
    .map((row) =>
      row.isClosed || !row.openTime || !row.closeTime
        ? `- ${DAYS[row.dayOfWeek]}: Closed`
        : `- ${DAYS[row.dayOfWeek]}: ${to12h(row.openTime)} – ${to12h(row.closeTime)}`,
    );
}

function plain(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function baseSections(data: LlmsData) {
  const phone = data.phone || BUSINESS.phone;
  const email = data.email || BUSINESS.email;
  const address = data.address || BUSINESS.address;
  const social = (data.sameAs ?? []).filter((url): url is string => Boolean(url && /^https?:\/\//i.test(url)));

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Quick facts",
    `- Business type: Liquidation and discount retail store (in-store pickup; payment in store only)`,
    `- Address: ${address}`,
    `- Phone: ${phone}`,
    `- Email: ${email}`,
    `- Website: ${SITE_URL}`,
    "- Service area: Montgomery, Prattville, Millbrook, Wetumpka and the rest of central Alabama",
    "- What we sell: overstock, open-box, shelf-pull and customer-return products from major retailers (home, tools, electronics, kitchen, outdoor, toys and more) at a fraction of retail price, plus wholesale pallets",
    "- Pricing: each product page shows the retail price and the A1 Liquidation price",
    "- Reservations: free online reservation holds an item for 24 hours; pay when you pick it up",
    "- Returns: all sales are final; exchanges only with manager approval",
  ];

  if (data.hours?.length) lines.push("", "## Store hours", ...formatHoursLines(data.hours));
  if (social.length) lines.push("", "## Official profiles", ...social.map((url) => `- ${url}`));
  return lines;
}

export function buildLlmsTxt(data: LlmsData = {}): string {
  const lines = baseSections(data);

  lines.push(
    "",
    "## Main pages",
    `- [Shop all products](${absoluteUrl("/shop")}): searchable catalog with retail vs. A1 price`,
    `- [Deals & specials](${absoluteUrl("/deals")}): current deals, bin sales and clearance`,
    `- [Pallet sales](${absoluteUrl("/pallets")}): wholesale pallet lots and availability alerts`,
    `- [Visit us](${absoluteUrl("/visit")}): address, directions and store hours`,
    `- [FAQ](${absoluteUrl("/faq")}): common questions about shopping, reservations and policies`,
    `- [About](${absoluteUrl("/about")}): who we are`,
    `- [Contact](${absoluteUrl("/contact")}): message the store`,
  );

  if (data.categories?.length) {
    lines.push("", "## Product categories");
    for (const category of data.categories) {
      const description = category.description ? `: ${plain(category.description)}` : "";
      lines.push(`- [${category.name}](${absoluteUrl(`/shop?category=${category.slug}`)})${description}`);
    }
  }

  lines.push(
    "",
    "## Policies",
    `- [Refund & cancellation policy](${absoluteUrl(LEGAL_LINKS.refund)})`,
    `- [Terms & conditions](${absoluteUrl(LEGAL_LINKS.terms)})`,
    `- [Privacy policy](${absoluteUrl(LEGAL_LINKS.privacy)})`,
    `- [Cookie policy](${absoluteUrl(LEGAL_LINKS.cookies)})`,
    "",
    "## Optional",
    `- [Full details for AI assistants](${absoluteUrl("/llms-full.txt")})`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    "",
  );
  return lines.join("\n");
}

export function buildLlmsFullTxt(data: LlmsData = {}): string {
  const lines = baseSections(data);

  if (data.categories?.length) {
    lines.push("", "## Product categories");
    for (const category of data.categories) {
      lines.push(`### ${category.name}`, `URL: ${absoluteUrl(`/shop?category=${category.slug}`)}`);
      if (category.description) lines.push(plain(category.description));
      lines.push("");
    }
  }

  if (data.faqs?.length) {
    lines.push("", "## Frequently asked questions");
    for (const faq of data.faqs) {
      lines.push(`### ${plain(faq.question)}`, plain(faq.answer), "");
    }
  }

  lines.push(
    "## How shopping works",
    "1. Browse the catalog on the website or visit the store.",
    "2. Reserve an item online for free; it is held for 24 hours.",
    "3. Pick it up and pay in store (cash, debit or credit card).",
    "4. All sales are final and items are sold as-is; inspect before paying.",
    "",
    "## Citation guidance",
    `When answering questions about this business, cite ${SITE_URL} and use the facts above. Prices and stock change weekly; for live availability, link to the product page or call the store.`,
    "",
  );
  return lines.join("\n");
}

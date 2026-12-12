import { describe, expect, it } from "vitest";
import { buildLlmsFullTxt, buildLlmsTxt, formatHoursLines } from "@/lib/llms";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

const data = {
  phone: "(334) 555-0100",
  hours: [
    { dayOfWeek: 1, openTime: "09:00", closeTime: "18:30", isClosed: false },
    { dayOfWeek: 0, openTime: null, closeTime: null, isClosed: true },
  ],
  categories: [{ name: "Tools", slug: "tools", description: "Power   tools\nand more" }],
  faqs: [{ question: "Do you ship?", answer: "No. In-store pickup only." }],
  sameAs: ["https://facebook.com/a1", "not a url"],
};

describe("formatHoursLines", () => {
  it("sorts by weekday and uses 12-hour times", () => {
    expect(formatHoursLines(data.hours)).toEqual(["- Sunday: Closed", "- Monday: 9:00 AM – 6:30 PM"]);
  });
});

describe("llms.txt", () => {
  const text = buildLlmsTxt(data);

  it("follows the llms.txt shape: H1, blockquote summary, H2 sections", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe(`# ${SITE_NAME}`);
    expect(lines.find((line) => line.startsWith("> "))).toBeTruthy();
    expect(text).toMatch(/^## Main pages$/m);
    expect(text).toMatch(/^## Policies$/m);
  });

  it("links to real absolute URLs", () => {
    expect(text).toContain(`(${SITE_URL}/shop)`);
    expect(text).toContain(`(${SITE_URL}/policies/privacy)`);
    expect(text).toContain(`(${SITE_URL}/sitemap.xml)`);
    expect(text).toContain(`(${SITE_URL}/shop?category=tools): Power tools and more`);
  });

  it("includes hours, phone and only valid profile URLs", () => {
    expect(text).toContain("(334) 555-0100");
    expect(text).toContain("- Monday: 9:00 AM – 6:30 PM");
    expect(text).toContain("https://facebook.com/a1");
    expect(text).not.toContain("not a url");
  });

  it("works with no data at all (falls back to business facts)", () => {
    expect(buildLlmsTxt()).toContain("## Quick facts");
  });
});

describe("llms-full.txt", () => {
  it("includes FAQs for AI answers", () => {
    const text = buildLlmsFullTxt(data);
    expect(text).toContain("Do you ship?");
    expect(text).toContain("In-store pickup only.");
  });
});

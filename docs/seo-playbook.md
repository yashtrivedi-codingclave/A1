# SEO / GEO playbook for A1 Liquidation & Bargain Outlet

The website now has the technical and on-page SEO built in. This file covers the parts that
**cannot be done in code**: off-page SEO and the one-time setup in Google / Bing.

> Honest expectation: nobody can promise a ranking in 1-2 days. A new site is usually
> *discovered and indexed* in a few days once the steps below are done. Ranking for competitive
> searches takes weeks to months. For local searches ("liquidation store Montgomery AL") a
> complete Google Business Profile is the fastest win and can show within days.

## What the code already does

| Area | Where |
| --- | --- |
| robots.txt (allows search + AI crawlers, hides /admin and /api) | `app/robots.ts` |
| sitemap.xml (pages, categories, products with images) | `app/sitemap.ts`, `lib/sitemap-pages.ts` |
| llms.txt and llms-full.txt for ChatGPT / Claude / Perplexity / Gemini | `app/llms.txt`, `app/llms-full.txt`, `lib/llms.ts` |
| Structured data: Store/LocalBusiness, WebSite, Product + Offer, Breadcrumb, FAQ | `lib/seo.ts`, `components/seo/json-ld.tsx` |
| Titles, descriptions, canonicals, Open Graph per page | `generateMetadata` in each `app/(public)` page |
| Google + Bing verification tags | Admin -> Settings -> Search Engines (SEO) |

## One-time setup (do this on launch day)

1. **Set the real domain.** In the hosting environment set `NEXT_PUBLIC_SITE_URL=https://your-real-domain.com`
   (no trailing slash) and redeploy. Every canonical, sitemap and schema URL is built from it.
2. **Google Search Console** (<https://search.google.com/search-console>)
   1. Add property -> *URL prefix* -> your domain.
   2. Choose *HTML tag*, copy the `content="..."` value (or the whole tag).
   3. Paste it in **Admin -> Settings -> Search Engines (SEO) -> Google verification**, save, then press *Verify*.
   4. *Sitemaps* -> submit `sitemap.xml`.
   5. *URL inspection* -> paste the home page, a product page and `/shop` -> **Request indexing**.
3. **Bing Webmaster Tools** (<https://www.bing.com/webmasters>) - import from Search Console, or paste the
   Bing code in the same Settings section. Bing also feeds ChatGPT search and Copilot, so do not skip it.
4. Open `/robots.txt`, `/sitemap.xml`, `/llms.txt` on the live site and confirm they load.
5. Test one product URL in the [Rich Results Test](https://search.google.com/test/rich-results) - it should show
   *Product* and *Breadcrumbs* with no errors.

## Google Business Profile (biggest local win)

1. Claim / create the profile at <https://business.google.com> using the **exact** name, address and phone below.
2. Primary category: *Liquidator* or *Discount store*; add *Outlet store*, *Wholesaler*.
3. Add hours (same as Admin -> Hours), website link, 10+ real photos of the store and shelves.
4. Add products / posts weekly (new arrivals, bin days, pallet drops).
5. Ask happy customers for Google reviews (a QR code at the counter works well). Reply to every review.

## NAP consistency

Name, Address and Phone must be **identical everywhere** (website footer, Google, Facebook, Yelp, directories).
Keep one canonical version, copy-paste it, and never abbreviate differently on different sites.

## Citations / directories (free, one hour of work)

Bing Places, Apple Business Connect, Yelp, Facebook Page, Instagram, TikTok, YouTube, Nextdoor, Yellow Pages,
Manta, MapQuest, Foursquare, BBB, Alabama / Montgomery chamber of commerce. Put your website URL on every
profile, and add the same links in **Admin -> Settings -> Social** so they appear in the site's schema (`sameAs`).

## Backlinks (quality over quantity)

- Local news / blogs: offer a "grand opening" or "how to shop liquidation" story.
- Local community groups, schools and charities you sponsor often link to sponsors.
- Reseller / deal-hunter communities (share real deals, never spam).
- Suppliers and brands you buy from sometimes have a "where to buy" page.
- Never buy links or join link farms - they can get the whole site penalised.

## Content that ranks and gets cited by AI

- Keep product titles specific (brand + model + size) and descriptions unique - the site turns these into rich results.
- Fill **Admin -> FAQs**; FAQ answers are published as FAQ schema and in `llms-full.txt`, which AI assistants quote.
- Post new deals regularly; fresh content gets re-crawled faster.
- Collect real reviews on product pages. Reviews are only added to schema when they are real and approved.

## Weekly routine (15 minutes)

1. Search Console -> *Pages*: fix anything under "Not indexed".
2. Search Console -> *Performance*: see which searches bring people, then add those words to relevant titles / FAQs.
3. Post one Google Business Profile update and reply to new reviews.
4. Ask 3 customers for a review.

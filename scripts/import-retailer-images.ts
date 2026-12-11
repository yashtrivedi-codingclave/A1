/**
 * Download verified retailer product images and attach them to active listings.
 * Run: node --env-file=.env --import tsx scripts/import-retailer-images.ts <retailer> [source-file]
 */
import { readFileSync } from "node:fs";
import { uploadToCloudinary } from "../lib/cloudinary";
import { prisma } from "../lib/prisma";

type VerifiedMatch = { sku: string; productUrl: string; imageUrl: string; manufacturerUrl?: string };
type Retailer = "home-depot" | "costco" | "target";
type ManifestIdentity = { retailer: Retailer; item: string; tcin?: string };

function validateMatch(retailer: Retailer, { sku, productUrl, imageUrl, manufacturerUrl }: VerifiedMatch) {
  const page = new URL(productUrl);
  const image = new URL(imageUrl);
  if (retailer === "target") {
    const isTargetPhoto = image.origin === "https://target.scene7.com" &&
      image.pathname.startsWith("/is/image/Target/");
    const isSimplehumanPhoto = manufacturerUrl && image.origin === "https://www.simplehuman.com" &&
      image.pathname.startsWith("/cdn/shop/products/") &&
      new URL(manufacturerUrl).origin === image.origin;
    return /^\d{8}$/.test(sku) && page.origin === "https://www.target.com" &&
      page.pathname.startsWith("/p/") && page.pathname.endsWith(`/A-${sku}`) &&
      (isTargetPhoto || isSimplehumanPhoto);
  }
  if (retailer === "costco") {
    return /^\d{6,8}$/.test(sku) && page.origin === "https://www.costco.com" &&
      page.pathname.startsWith("/p/") && image.origin === "https://gdx-assets.costco.com";
  }
  return /^(?:\d{6}|\d{10})$/.test(sku) &&
    page.origin === "https://www.homedepot.com" && /^\/p\/(?:[^/]+\/)?\d{9}$/.test(page.pathname) &&
    image.origin === "https://images.thdstatic.com" && image.pathname.startsWith("/productImages/");
}

async function main() {
  const retailer = process.argv[2];
  if (retailer !== "home-depot" && retailer !== "costco" && retailer !== "target") {
    throw new Error("Specify home-depot, costco, or target.");
  }
  const file = process.argv[3] ?? new URL(`../prisma/data/${retailer}-image-sources.json`, import.meta.url);
  const matches: VerifiedMatch[] = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(matches) || !matches.length || !matches.every((match) => validateMatch(retailer, match)) ||
      new Set(matches.map(({ sku }) => sku)).size !== matches.length) {
    throw new Error(`Expected unique ${retailer} identifiers with official product and image URLs.`);
  }

  const storefrontListings = {
    deletedAt: null,
    status: "ACTIVE" as const,
    ...(retailer === "target"
      ? { OR: [{ slug: { startsWith: "lp" } }, { slug: { startsWith: "target-" } }] }
      : { slug: { startsWith: `${retailer}-` } }),
  };
  const products = await prisma.product.findMany({
    where: storefrontListings,
    select: {
      id: true, slug: true, title: true, tcin: true,
      images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
  const targetIdentifiers = new Map<string, string>();
  if (retailer === "target") {
    const manifest: ManifestIdentity[] = JSON.parse(
      readFileSync(new URL("../prisma/data/highlighted-products.json", import.meta.url), "utf8"),
    );
    for (const { retailer, item, tcin } of manifest) {
      if (retailer === "target" && tcin) targetIdentifiers.set(item.toLowerCase(), tcin);
    }
  }

  let failures = 0;
  const images: { productId: string; url: string; alt: string; sortOrder: number }[] = [];
  async function prepareImage({ sku, imageUrl }: VerifiedMatch) {
    const listings = products.filter(({ slug, tcin }) => {
      if (retailer !== "target") return slug.startsWith(`${retailer}-${sku}-`);
      const item = slug.replace(/^target-/, "").split("-", 1)[0];
      return targetIdentifiers.get(item) === sku && (!tcin || tcin === sku);
    });
    if (!listings.length) {
      failures++;
      console.error(`${sku}: no active ${retailer} listing matches this identifier`);
      return;
    }
    const missing = listings.filter(({ images }) => !images.length);
    if (!missing.length) return;

    try {
      const folder = `a1liquidation/products/${retailer}`;
      const existing = listings.flatMap(({ images }) => images).find(({ url }) => {
        const image = new URL(url, "https://example.invalid");
        return image.hostname === "res.cloudinary.com" &&
          image.pathname.includes(`/${folder}/${sku}.`);
      });
      let url = existing?.url;
      if (!url) {
        const response = await fetch(imageUrl, { redirect: "error", signal: AbortSignal.timeout(20_000) });
        const mimeType = response.headers.get("content-type")?.split(";")[0];
        if (!response.ok || !mimeType || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(mimeType)) {
          throw new Error(`Image response: ${response.status}, ${mimeType ?? "unknown format"}`);
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length || buffer.length > 10 * 1024 * 1024) throw new Error("Invalid image size");
        ({ url } = await uploadToCloudinary(buffer, { folder, filename: sku }));
      }

      const uploadedUrl = url;
      images.push(...missing.map(({ id, title }) => ({
        productId: id, url: uploadedUrl, alt: title, sortOrder: 0,
      })));
    } catch (error) {
      failures++;
      console.error(`${sku}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (let offset = 0; offset < matches.length; offset += 4) {
    await Promise.all(matches.slice(offset, offset + 4).map(prepareImage));
  }
  const attached = images.length ? await prisma.$transaction(async (tx) => {
    const available = new Set((await tx.product.findMany({
      where: {
        id: { in: images.map(({ productId }) => productId) },
        status: "ACTIVE", deletedAt: null, images: { none: {} },
      },
      select: { id: true },
    })).map(({ id }) => id));
    return (await tx.productImage.createMany({
      data: images.filter(({ productId }) => available.has(productId)),
    })).count;
  }, { isolationLevel: "Serializable", maxWait: 20_000, timeout: 30_000 }) : 0;
  const totals = await prisma.product.count({
    where: { ...storefrontListings, images: { some: {} } },
  });
  console.log(`Attached ${attached} images. ${totals} of ${products.length} active ${retailer} listings have images. ${failures} failed identifiers.`);
  if (failures) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());

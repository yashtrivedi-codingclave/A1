/**
 * Fetches Home Depot product images by SKU and uploads to Cloudinary.
 * Run: npx tsx scripts/fetch-hd-images.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { PrismaClient } from "../app/generated/prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { v2 as cloudinary } from "cloudinary";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as never);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

/** Extract SKU from slug like hd-2569242-1005485287-title */
function skuFromSlug(slug: string): string | null {
  const parts = slug.split("-");
  // parts[0]='hd', parts[1]=orderId, parts[2]=sku
  if (parts.length >= 3 && parts[0] === "hd") return parts[2];
  return null;
}

/** Fetch HD product page and extract main image URL from JSON-LD */
async function fetchHdImage(sku: string): Promise<string | null> {
  try {
    const searchUrl = `https://www.homedepot.com/s/${sku}`;
    const res = await fetch(searchUrl, { headers: HEADERS, redirect: "follow" });
    if (!res.ok) return null;
    const html = await res.text();

    // Extract first ld+json with "image" array
    const jsonLdBlocks = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g) ?? [];
    for (const block of jsonLdBlocks) {
      const json = block.replace(/<[^>]+>/g, "").trim();
      try {
        const data = JSON.parse(json);
        const imgs: string[] = Array.isArray(data.image) ? data.image : data.image ? [data.image] : [];
        // prefer _600 image
        const img600 = imgs.find(u => u.includes("_600"));
        if (img600) return img600;
        if (imgs.length > 0) return imgs[0];
      } catch { continue; }
    }

    // Fallback: grab first thdstatic.com image that isn't a thumbnail
    const imgMatch = html.match(/https:\/\/images\.thdstatic\.com\/productImages\/[^"']+_600\.jpg/);
    if (imgMatch) return imgMatch[0];

    return null;
  } catch (e) {
    console.error(`  Fetch error for SKU ${sku}:`, (e as Error).message);
    return null;
  }
}

/** Upload image URL directly to Cloudinary */
async function uploadToCloudinary(imageUrl: string, productSlug: string): Promise<string | null> {
  try {
    const result = await cloudinary.uploader.upload(imageUrl, {
      folder: "a1liquidation/products",
      public_id: productSlug.slice(0, 60),
      overwrite: false,
      resource_type: "image",
    });
    return result.secure_url;
  } catch (e) {
    console.error(`  Cloudinary upload error:`, (e as Error).message);
    return null;
  }
}

async function main() {
  // Get all HD products without images
  const products = await prisma.product.findMany({
    where: {
      slug: { startsWith: "hd-" },
      status: "ACTIVE",
      deletedAt: null,
      images: { none: {} },
    },
    select: { id: true, slug: true, title: true },
    orderBy: { createdAt: "asc" },
  });

  console.log(`Found ${products.length} HD products without images.`);

  let done = 0, failed = 0, noImage = 0;

  for (const product of products) {
    const sku = skuFromSlug(product.slug);
    if (!sku) { noImage++; continue; }

    process.stdout.write(`[${done + failed + noImage + 1}/${products.length}] SKU ${sku} — `);

    const imageUrl = await fetchHdImage(sku);
    if (!imageUrl) {
      console.log("no image found");
      noImage++;
      await sleep(500);
      continue;
    }

    const cloudUrl = await uploadToCloudinary(imageUrl, product.slug);
    if (!cloudUrl) {
      console.log("upload failed");
      failed++;
      await sleep(500);
      continue;
    }

    await prisma.productImage.create({
      data: {
        productId: product.id,
        url: cloudUrl,
        alt: product.title,
        sortOrder: 0,
      },
    });

    console.log(`✓ ${cloudUrl.slice(-40)}`);
    done++;

    // Rate limit: 1.5s between requests to avoid HD blocking
    await sleep(1500);
  }

  console.log(`\nDone! ✓ ${done} uploaded, ${noImage} no image, ${failed} failed.`);
  await prisma.$disconnect();
  await pool.end();
}

main().catch(console.error);

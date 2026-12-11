import { config } from "dotenv";
config({ path: ".env.local" });
import { PrismaClient } from "../app/generated/prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { isCloudinaryImageUrl } from "../lib/storefront-images";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as never);

async function main() {
  const slug = process.argv[2];
  const imageUrl = process.argv[3];
  const altText = process.argv[4] ?? "";

  if (!slug || !imageUrl) {
    console.error("Usage: npx tsx scripts/save-hd-image.ts <slug-pattern> <cloudinaryImageUrl> [altText]");
    process.exit(1);
  }

  if (!isCloudinaryImageUrl(imageUrl)) {
    throw new Error("Upload the product image to Cloudinary first.");
  }

  const product = await prisma.product.findFirst({
    where: { slug: { contains: slug } },
    select: { id: true, slug: true, title: true },
  });

  if (!product) {
    console.error("Product not found for slug pattern:", slug);
    process.exit(1);
  }

  // Check if image already exists
  const existing = await prisma.productImage.findFirst({
    where: { productId: product.id },
  });

  if (existing) {
    console.log("Image already exists for", product.slug, ":", existing.url);
    process.exit(0);
  }

  const img = await prisma.productImage.create({
    data: {
      productId: product.id,
      url: imageUrl,
      alt: altText || product.title,
      sortOrder: 0,
    },
  });

  console.log("Created ProductImage", img.id, "for", product.slug);
}

main().finally(() => pool.end());

import { readFileSync } from "node:fs";
import type { Prisma } from "../app/generated/prisma/client";
import { prisma } from "../lib/prisma";

type ManifestRow = {
  retailer: string;
  item: string;
  pallet: string;
  title: string;
  qty: number;
  retailCents: number;
  manifestPriceCents: number;
  red: boolean;
  yellow: boolean;
  brand?: string;
  model?: string;
  upc?: string;
  tcin?: string;
  condition?: string;
  category?: string;
  subcategory?: string;
  department?: string;
};

function categorySlug(row: ManifestRow) {
  if (row.department?.toLowerCase().match(/tools|construction/)) return "tools";
  switch (row.category) {
    case "TVS":
      return "electronics";
    case "SEASONAL":
      return "seasonal";
    case "PLUMBING":
    case "BUILDING_AND_":
    case "DOORS_AND_WI":
    case "EQUIPMENT_AN":
    case "FLOORING_AND_":
      return "tools";
    case "HEATING_COOLIN":
      return "appliances";
    case "STORAGE":
      return "storage";
    case "BEDDING":
    case "MATTRESSES":
    case "HOME_DECOR":
    case "BEDROOM_FURN":
    case "BATHROOM_FUR":
    case "LIVING_ROOM_F":
    case "MIXED_FURNITU":
      return "furniture";
    default:
      return "home-kitchen";
  }
}

async function main() {
  const rows: ManifestRow[] = JSON.parse(readFileSync(
    new URL("../prisma/data/highlighted-products.json", import.meta.url),
    "utf8",
  ));
  if (!rows.length || rows.some((row) =>
    (!row.red && !row.yellow) || !row.title || !row.item || !row.pallet ||
    !Number.isInteger(row.qty) || row.qty <= 0 ||
    !Number.isInteger(row.manifestPriceCents) || row.manifestPriceCents <= 0 ||
    !Number.isInteger(row.retailCents) || row.retailCents < row.manifestPriceCents
  )) {
    throw new Error("Highlighted catalog contains an invalid row.");
  }

  const apply = process.argv.includes("--apply");
  await prisma.$transaction(async (db) => {
    const products = await db.product.findMany({
      select: {
        id: true, slug: true, status: true, deletedAt: true,
        retailPrice: true, a1Price: true,
      },
    });
    const categories = new Map((await db.category.findMany({
      where: { isActive: true },
      select: { id: true, slug: true },
    })).map(({ id, slug }) => [slug, id]));
    const slugs = new Map(products.map((product) => [product.slug, product]));
    const occurrences = new Map<string, number>();
    const selected = new Set<string>();
    const newProducts: Prisma.ProductCreateManyInput[] = [];

    for (const row of rows) {
      const sourceKey = `${row.retailer}-${row.item}-${row.pallet}`.toLowerCase();
      const occurrence = (occurrences.get(sourceKey) ?? 0) + 1;
      occurrences.set(sourceKey, occurrence);
      const slug = occurrence === 1 ? sourceKey : `${sourceKey}-${occurrence}`;
      const prefix = `${row.item.toLowerCase()}-`;
      const existing = slugs.get(slug) ?? (row.retailer === "target"
        ? products.find((product) => product.slug.startsWith(prefix))
        : undefined);
      const pricing = {
        retailPrice: (row.retailCents / 100).toFixed(2),
        a1Price: (row.manifestPriceCents / 100).toFixed(2),
      };
      if (existing) {
        if (selected.has(existing.id) || existing.deletedAt) {
          throw new Error(`Conflicting existing product for ${slug}.`);
        }
        // Keep live stock, product URLs, images, and existing reservations.
        selected.add(existing.id);
        const needsUpdate = existing.status !== "ACTIVE" ||
          !existing.retailPrice.equals(pricing.retailPrice) ||
          !existing.a1Price.equals(pricing.a1Price);
        if (apply && needsUpdate) await db.product.update({
          where: { id: existing.id },
          data: { ...pricing, status: "ACTIVE" },
        });
        continue;
      }

      const categoryId = categories.get(categorySlug(row)) ?? categories.get("home-kitchen");
      if (!categoryId) throw new Error(`Missing active category for ${slug}.`);
      newProducts.push({
        ...pricing,
        status: "ACTIVE",
        isNewArrival: row.yellow,
        slug,
        title: row.title,
        categoryId,
        subcategory: row.subcategory,
        model: row.model,
        brand: row.brand,
        upc: row.upc,
        tcin: row.tcin,
        condition: row.condition,
        qty: row.qty,
      });
    }

    const unlisted = products.filter((product) =>
      product.status === "ACTIVE" && !product.deletedAt && !selected.has(product.id)
    );
    if (apply) {
      if (newProducts.length) await db.product.createMany({ data: newProducts });
      await db.dealProduct.updateMany({
        where: {
          productId: { in: [...selected] },
          deal: { isActive: true },
          dealPrice: { not: null },
        },
        data: { dealPrice: null },
      });
      await db.product.updateMany({
        where: { id: { in: unlisted.map(({ id }) => id) }, status: "ACTIVE" },
        data: { status: "DRAFT" },
      });
      const visible = await db.product.count({ where: { status: "ACTIVE", deletedAt: null } });
      if (visible !== rows.length) throw new Error(`Expected ${rows.length} listings, found ${visible}.`);
    }
    console.log(`${apply ? "Applied" : "Preview"}: ${rows.length} marked rows, ${newProducts.length} new, ${selected.size} matched, ${unlisted.length} moved to draft.`);
  }, { isolationLevel: "Serializable", maxWait: 20_000, timeout: 120_000 });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());

/** Run with --apply after reviewing the default preview. */
import { readFileSync } from "node:fs";
import { prisma } from "../lib/prisma";
import { createProductCodeAllocator, normalizeProductCode } from "../lib/product-code";
import { slugifyText } from "../lib/product-import";

type ManifestItem = {
  retailer: "home-depot" | "costco" | "target";
  item: string;
  pallet: string;
  tcin?: string;
  brand?: string;
  model?: string;
};

const retailers = {
  "home-depot": { name: "Home Depot", label: "SKU", prefix: "HD" },
  costco: { name: "Costco", label: "Item #", prefix: "COSTCO" },
  target: { name: "Target", label: "TCIN", prefix: "TARGET" },
};

function manifestSlug(row: ManifestItem) {
  return `${row.retailer}-${row.item}-${row.pallet}`.toLowerCase();
}

async function main() {
  const manifest: ManifestItem[] = JSON.parse(readFileSync(
    new URL("../prisma/data/highlighted-products.json", import.meta.url), "utf8",
  ));
  const itemsBySlug = new Map(manifest.map((item) => [manifestSlug(item), item]));
  const legacyTargetItems = new Map(manifest
    .filter((item) => item.retailer === "target")
    .map((item) => [item.item.toLowerCase(), item]));
  const apply = process.argv.includes("--apply");

  await prisma.$transaction(async (db) => {
    const products = await db.product.findMany({
      select: {
        id: true, title: true, slug: true, productCode: true, brand: true, model: true,
        tcin: true, description: true, status: true, deletedAt: true,
        category: { select: { name: true } },
      },
      orderBy: { slug: "asc" },
    });
    const codes = createProductCodeAllocator(products.map((product) => product.productCode));
    const slugs = new Set(products.map((product) => product.slug));
    const totals = { active: 0, matched: 0, codes: 0, descriptions: 0, slugs: 0, tcins: 0 };

    for (const product of products) {
      if (product.status !== "ACTIVE" || product.deletedAt) continue;
      totals.active++;
      const source = itemsBySlug.get(product.slug)
        ?? itemsBySlug.get(product.slug.replace(/-\d+$/, ""))
        ?? legacyTargetItems.get(product.slug.split("-")[0]);
      if (source) totals.matched++;
      const retailer = source && retailers[source.retailer];
      const tcin = source?.retailer === "target" && source.tcin && !product.tcin ? source.tcin : undefined;
      if (tcin) totals.tcins++;
      const sourceIdentifier = source?.retailer === "target" ? (source.tcin || product.tcin || source.item) : source?.item;
      let productCode: string | undefined;
      if (retailer && sourceIdentifier && (!product.productCode || /^A1LB-\d+$/i.test(product.productCode))) {
        const code = normalizeProductCode(sourceIdentifier);
        if (code) {
          productCode = codes.claim(code) ?? codes.claim(`${retailer.prefix}-${code}`) ?? undefined;
          for (let suffix = 2; !productCode; suffix++) {
            productCode = codes.claim(`${retailer.prefix}-${code}-${suffix}`) ?? undefined;
          }
          totals.codes++;
        }
      }
      let slug: string | undefined;
      if (!product.slug.trim()) {
        const base = slugifyText(product.title);
        slug = base;
        for (let suffix = 2; slugs.has(slug); suffix++) slug = `${base}-${suffix}`;
        slugs.add(slug);
        totals.slugs++;
      }
      let description: string | undefined;
      if (!product.description?.trim()) {
        const title = product.title.trim();
        const model = product.model || source?.model;
        const brand = product.brand || source?.brand;
        const label = source?.retailer === "target" && !source?.tcin && !product.tcin ? "manifest item" : retailer?.label;
        const details = [
          brand && !title.toLowerCase().includes(brand.toLowerCase()) && `Brand: ${brand}`,
          model && !title.toLowerCase().includes(model.toLowerCase()) && `Model: ${model}`,
          retailer && sourceIdentifier && `${retailer.name} ${label}: ${sourceIdentifier}`,
        ].filter(Boolean);
        description = `${title.replace(/[.!?]+$/, "")}. Listed under ${product.category.name} at A1 Liquidation & Bargain Outlet.${details.length ? ` ${details.join(" · ")}.` : ""}`;
        totals.descriptions++;
      }
      if (apply && (productCode || slug || description || tcin)) {
        await db.product.update({ where: { id: product.id }, data: { productCode, slug, description, tcin } });
      }
    }
    console.log(apply ? "Applied" : "Preview", totals);
  }, { isolationLevel: "Serializable", maxWait: 20_000, timeout: 120_000 });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());

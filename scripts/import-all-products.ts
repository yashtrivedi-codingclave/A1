/**
 * One-off: import ALL CSV rows as Products (not just top-20-per-pallet).
 * Safe to re-run — skips slugs that already exist.
 */
import "dotenv/config";
import { readFileSync } from "fs";
import { join } from "path";
import { PrismaClient } from "../app/generated/prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { parsePalletCsv } from "../lib/csv-parser";

async function main() {
  const url = (process.env.DIRECT_URL || process.env.DATABASE_URL || "").trim();
  const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
  const adapter = new PrismaPg(pool);
  const db = new PrismaClient({ adapter } as never);

  const csvText = readFileSync(join(__dirname, "../prisma/data/pallet-manifest.csv"), "utf-8");
  const { palletGroups, errors } = parsePalletCsv(csvText);
  if (errors.length) errors.slice(0, 5).forEach(e => console.warn("CSV:", e));

  const storageCat = await db.category.findUnique({ where: { slug: "storage" } });
  if (!storageCat) throw new Error("storage category not found");

  let inserted = 0;
  let skipped = 0;

  for (const [palletId, rows] of palletGroups) {
    const pallet = await db.pallet.findUnique({ where: { palletId } });
    if (!pallet) { console.warn(`Pallet ${palletId} not in DB — skipping`); continue; }

    for (const item of rows.filter(r => r.a1Price > 0)) {
      const slug = `${item.itemNumber.toLowerCase()}-${item.description
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 40)}`;

      const existing = await db.product.findUnique({ where: { slug } });
      if (existing) { skipped++; continue; }

      await db.product.create({
        data: {
          title: item.description,
          slug,
          categoryId: storageCat.id,
          subcategory: item.subcategory || null,
          brand: item.brand || null,
          model: item.model || null,
          upc: item.upc || null,
          tcin: item.tcin || null,
          condition: item.condition || null,
          qty: item.qty,
          retailPrice: item.retailPrice,
          a1Price: item.a1Price,
          status: "ACTIVE",
          isNewArrival: true,
          palletId: pallet.id,
        },
      });
      inserted++;
    }
    console.log(`Pallet ${palletId}: done`);
  }

  console.log(`\nInserted: ${inserted}  |  Already existed: ${skipped}`);
  await db.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });

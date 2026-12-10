import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as never);

const pallets = [
  // --- Amazon Returns ---
  { palletId: "PTAM10001", title: "Amazon Returns – Mixed Electronics", theme: "Electronics", unitCount: 48, totalRetail: 3200, a1Price: 980, notes: "Laptops, tablets, earbuds, cables. Mostly open-box or customer returns." },
  { palletId: "PTAM10002", title: "Amazon Returns – Home & Kitchen", theme: "Home & Kitchen", unitCount: 62, totalRetail: 2800, a1Price: 850, notes: "Air fryers, coffee makers, cookware, small appliances." },
  { palletId: "PTAM10003", title: "Amazon Returns – Toys & Games", theme: "Toys", unitCount: 75, totalRetail: 1900, a1Price: 550, notes: "Action figures, board games, LEGO sets, outdoor toys." },
  { palletId: "PTAM10004", title: "Amazon Returns – Beauty & Personal Care", theme: "Beauty", unitCount: 90, totalRetail: 2100, a1Price: 620, notes: "Skincare, haircare, grooming tools, vitamins." },
  { palletId: "PTAM10005", title: "Amazon Returns – Tools & Hardware", theme: "Tools", unitCount: 40, totalRetail: 3600, a1Price: 1100, notes: "Power tools, hand tools, drill bits, measuring equipment." },
  { palletId: "PTAM10006", title: "Amazon Returns – Clothing & Shoes", theme: "Clothing", unitCount: 110, totalRetail: 2400, a1Price: 720, notes: "Mixed sizes and brands, men/women/kids." },
  { palletId: "PTAM10007", title: "Amazon Returns – Office Supplies", theme: "Office", unitCount: 85, totalRetail: 1600, a1Price: 480, notes: "Printers, ink, paper shredders, desk accessories." },
  { palletId: "PTAM10008", title: "Amazon Returns – Sports & Outdoors", theme: "Sports", unitCount: 55, totalRetail: 2900, a1Price: 870, notes: "Weights, yoga mats, camping gear, bicycles." },
  { palletId: "PTAM10009", title: "Amazon Returns – Baby & Kids", theme: "Baby", unitCount: 68, totalRetail: 2200, a1Price: 660, notes: "Car seats, strollers, monitors, clothing, toys." },
  { palletId: "PTAM10010", title: "Amazon Returns – Pet Supplies", theme: "Pets", unitCount: 72, totalRetail: 1750, a1Price: 520, notes: "Food, beds, crates, leashes, grooming products." },

  // --- Target Liquidation ---
  { palletId: "PTTG20001", title: "Target Liquidation – Home Décor", theme: "Home Décor", unitCount: 58, totalRetail: 3100, a1Price: 940, notes: "Candles, picture frames, rugs, throws, planters." },
  { palletId: "PTTG20002", title: "Target Liquidation – Electronics", theme: "Electronics", unitCount: 32, totalRetail: 4200, a1Price: 1280, notes: "Smart TVs, gaming accessories, Bluetooth speakers." },
  { palletId: "PTTG20003", title: "Target Liquidation – Seasonal", theme: "Seasonal", unitCount: 95, totalRetail: 1800, a1Price: 540, notes: "Holiday decorations, seasonal apparel, garden items." },
  { palletId: "PTTG20004", title: "Target Liquidation – Grocery & Pantry", theme: "Grocery", unitCount: 120, totalRetail: 1400, a1Price: 420, notes: "Dry goods, snacks, beverages. All within expiry dates." },
  { palletId: "PTTG20005", title: "Target Liquidation – Furniture", theme: "Furniture", unitCount: 15, totalRetail: 5500, a1Price: 1650, notes: "Shelving units, side tables, storage ottomans, chairs." },
  { palletId: "PTTG20006", title: "Target Liquidation – Clothing Mixed", theme: "Clothing", unitCount: 130, totalRetail: 2600, a1Price: 780, notes: "Men, women, kids — mixed brands and sizes." },
  { palletId: "PTTG20007", title: "Target Liquidation – Toys & Games", theme: "Toys", unitCount: 80, totalRetail: 2000, a1Price: 600, notes: "Board games, dolls, action figures, educational toys." },
  { palletId: "PTTG20008", title: "Target Liquidation – Sporting Goods", theme: "Sports", unitCount: 45, totalRetail: 3400, a1Price: 1020, notes: "Exercise equipment, bikes, outdoor recreation." },

  // --- Retail Liquidation ---
  { palletId: "PTWM30001", title: "Retail Liquidation – Mixed General Merchandise", theme: "General", unitCount: 100, totalRetail: 3800, a1Price: 1140, notes: "Electronics, clothing, home goods, toys — mixed lot." },
  { palletId: "PTWM30002", title: "Retail Liquidation – Electronics", theme: "Electronics", unitCount: 36, totalRetail: 4800, a1Price: 1440, notes: "Tablets, phones, gaming consoles, TVs." },
  { palletId: "PTWM30003", title: "Retail Liquidation – Home Appliances", theme: "Appliances", unitCount: 28, totalRetail: 5200, a1Price: 1560, notes: "Washers, dryers, refrigerators (small/countertop), microwaves." },
  { palletId: "PTWM30004", title: "Retail Liquidation – Health & Beauty", theme: "Beauty", unitCount: 95, totalRetail: 1900, a1Price: 570, notes: "OTC medicine, vitamins, skincare, shampoos." },
  { palletId: "PTWM30005", title: "Retail Liquidation – Outdoor & Garden", theme: "Outdoor", unitCount: 42, totalRetail: 3300, a1Price: 990, notes: "Patio furniture, grills, hoses, planters, lawn tools." },
  { palletId: "PTWM30006", title: "Retail Liquidation – Baby Products", theme: "Baby", unitCount: 65, totalRetail: 2500, a1Price: 750, notes: "Diapers, clothing, feeding, play mats, cribs." },
  { palletId: "PTWM30007", title: "Retail Liquidation – Tools & Auto", theme: "Tools", unitCount: 50, totalRetail: 4000, a1Price: 1200, notes: "Mechanic tools, car accessories, power tools." },

  // --- Home Depot Overstock ---
  { palletId: "PTHD40001", title: "Home Depot Overstock – Power Tools", theme: "Tools", unitCount: 30, totalRetail: 6500, a1Price: 1950, notes: "Drills, saws, sanders, routers. Brand new overstock." },
  { palletId: "PTHD40002", title: "Home Depot Overstock – Hand Tools", theme: "Tools", unitCount: 65, totalRetail: 2800, a1Price: 840, notes: "Hammers, wrenches, screwdrivers, levels." },
  { palletId: "PTHD40003", title: "Home Depot Overstock – Lighting", theme: "Lighting", unitCount: 70, totalRetail: 3200, a1Price: 960, notes: "LED bulbs, fixtures, smart lighting, outdoor lights." },
  { palletId: "PTHD40004", title: "Home Depot Overstock – Paint & Supplies", theme: "Paint", unitCount: 55, totalRetail: 2100, a1Price: 630, notes: "Interior/exterior paints, brushes, rollers, trays." },
  { palletId: "PTHD40005", title: "Home Depot Overstock – Storage & Shelving", theme: "Storage", unitCount: 40, totalRetail: 3700, a1Price: 1110, notes: "Garage shelving, bins, cabinets, tool chests." },
  { palletId: "PTHD40006", title: "Home Depot Overstock – Plumbing", theme: "Plumbing", unitCount: 80, totalRetail: 2400, a1Price: 720, notes: "Faucets, pipes, valves, shower heads." },

  // --- Costco Overstock ---
  { palletId: "PTCO50001", title: "Costco Overstock – Electronics Bundle", theme: "Electronics", unitCount: 25, totalRetail: 7200, a1Price: 2160, notes: "Smart TVs, laptops, printers — Costco overstock." },
  { palletId: "PTCO50002", title: "Costco Overstock – Clothing & Accessories", theme: "Clothing", unitCount: 140, totalRetail: 2900, a1Price: 870, notes: "Jackets, jeans, activewear, bags — Kirkland and name brands." },
  { palletId: "PTCO50003", title: "Costco Overstock – Food & Beverages", theme: "Grocery", unitCount: 200, totalRetail: 1800, a1Price: 540, notes: "Bulk snacks, drinks, canned goods. All in-date." },
  { palletId: "PTCO50004", title: "Costco Overstock – Furniture & Home", theme: "Furniture", unitCount: 18, totalRetail: 6800, a1Price: 2040, notes: "Sofas, dining sets, office chairs, bed frames." },
  { palletId: "PTCO50005", title: "Costco Overstock – Outdoor & Sports", theme: "Outdoor", unitCount: 35, totalRetail: 5100, a1Price: 1530, notes: "Kayaks, patio sets, grills, camping gear." },

  // --- Mixed Lots ---
  { palletId: "PTMX60001", title: "Mixed Retail Returns – Electronics & Gadgets", theme: "Electronics", unitCount: 55, totalRetail: 4500, a1Price: 1350, notes: "Multi-retailer returns. Phones, earbuds, smart home devices." },
  { palletId: "PTMX60002", title: "Mixed Retail Returns – Clothing Mega Lot", theme: "Clothing", unitCount: 200, totalRetail: 3800, a1Price: 1140, notes: "200+ clothing items from multiple retailers. All sizes." },
  { palletId: "PTMX60003", title: "Mixed Retail Returns – Home Goods", theme: "Home", unitCount: 90, totalRetail: 3200, a1Price: 960, notes: "Kitchenware, bedding, decor from major retailers." },
  { palletId: "PTMX60004", title: "Mixed Retail Returns – Toys Mega Lot", theme: "Toys", unitCount: 150, totalRetail: 3600, a1Price: 1080, notes: "150+ toys from multiple retailers. Great for resellers." },
  { palletId: "PTMX60005", title: "Mixed Retail Returns – Beauty & Health", theme: "Beauty", unitCount: 180, totalRetail: 2700, a1Price: 810, notes: "Skincare, supplements, haircare from top brands." },
  { palletId: "PTMX60006", title: "Mixed Retail Returns – Sports & Fitness", theme: "Sports", unitCount: 60, totalRetail: 4100, a1Price: 1230, notes: "Treadmills, weights, bikes, yoga accessories." },
  { palletId: "PTMX60007", title: "Mixed Retail Returns – Tools & Hardware", theme: "Tools", unitCount: 70, totalRetail: 4800, a1Price: 1440, notes: "Power and hand tools from major retailer returns." },
  { palletId: "PTMX60008", title: "Mixed Retail Returns – Furniture Lot", theme: "Furniture", unitCount: 20, totalRetail: 7500, a1Price: 2250, notes: "Sofas, tables, chairs — great condition, light use." },
];

async function main() {
  console.log(`Seeding ${pallets.length} pallets…`);
  for (const p of pallets) {
    await prisma.pallet.upsert({
      where: { palletId: p.palletId },
      update: {},
      create: {
        palletId: p.palletId,
        title: p.title,
        theme: p.theme,
        unitCount: p.unitCount,
        totalRetail: p.totalRetail,
        a1Price: p.a1Price,
        notes: p.notes,
        status: "AVAILABLE",
      },
    });
    process.stdout.write(".");
  }
  const total = await prisma.pallet.count();
  console.log(`\nDone! Total pallets: ${total}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

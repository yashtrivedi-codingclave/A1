/**
 * Database seed — run with: npx prisma db seed
 * Creates: admin user, categories, business hours, settings, FAQs,
 *          sample reviews, sample deal, and 6 pallets from the CSV manifest.
 */

import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { UserRole } from "../app/generated/prisma/enums";
import bcrypt from "bcryptjs";
import { DEFAULT_HOURS } from "../lib/hours";
import { parsePalletCsv, palletTotals } from "../lib/csv-parser";
import { readFileSync } from "fs";
import { join } from "path";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL not set in .env");
  // Use direct URL for seed (not pooler) so we get a real connection
  const url = (process.env.DIRECT_URL || connectionString).trim();
  const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter } as unknown as ConstructorParameters<typeof PrismaClient>[0]);
}

// ─── Categories ───────────────────────────────────────────────────────────────

const CATEGORIES = [
  { name: "Home & Kitchen Essentials", slug: "home-kitchen", icon: "UtensilsCrossed", sortOrder: 1 },
  { name: "Electronics & Accessories",  slug: "electronics",  icon: "Plug",           sortOrder: 2 },
  { name: "Small Appliances",           slug: "appliances",   icon: "Microwave",      sortOrder: 3 },
  { name: "Toys & Kids' Products",      slug: "toys-kids",    icon: "Gamepad2",       sortOrder: 4 },
  { name: "Beauty & Personal Care",     slug: "beauty",       icon: "Sparkles",       sortOrder: 6 },
  { name: "Tools & Hardware",           slug: "tools",        icon: "Wrench",         sortOrder: 7 },
  { name: "Furniture & Home Décor",     slug: "furniture",    icon: "Sofa",           sortOrder: 8 },
  { name: "Seasonal Merchandise",       slug: "seasonal",     icon: "Sun",            sortOrder: 9 },
  { name: "Bin Sales",                  slug: "bin-sales",    icon: "Package",        sortOrder: 10 },
  { name: "Clearance & Special Bargains", slug: "clearance",  icon: "Tag",            sortOrder: 11 },
  { name: "Storage & Organization",     slug: "storage",      icon: "Archive",        sortOrder: 12 },
];

// ─── Settings ─────────────────────────────────────────────────────────────────

const SETTINGS: Record<string, unknown> = {
  businessName:    "A1 Liquidation & Bargain Outlet",
  tagline:         "SHOP MORE. SPEND LESS. SAVE PLENTY.",
  tagline2:        "SAY NO TO RETAIL PRICES",
  phone:           "(334) 239-7069",
  email:           "hello@a1liquidation.example",
  address:         "2807 Lower Wetumpka Rd, Montgomery, AL 36110",
  mapLat:          "32.3792",
  mapLng:          "-86.2954",
  parkingNote:     "Free parking available on-site.",
  disclaimer:      "Inventory changes daily. Prices and availability may vary. Items sold as-is unless stated.",
  grandOpeningDate: "",
  announcementBar:  { text: "Grand Opening Specials — Say No To Retail Prices!", link: "/deals", active: true },
  socialFacebook:  "",
  socialInstagram: "",
  socialTikTok:    "",
  socialYouTube:   "",
  socialThreads:   "",
  logoUrl:         "https://res.cloudinary.com/pjszdkk9/image/upload/v1796983870/a1liquidation/storefront/logo.jpg",
  faviconUrl:      "https://res.cloudinary.com/pjszdkk9/image/upload/v1796992621/a1liquidation/storefront/favicon-from-logo.png",
  googleReviewUrl: "",
  domain:          "",
  showSampleReviews: false,
  binSaleSchedule: "Prices drop throughout the week — come early for the best selection!",
  lowStockThreshold: 3,
};

// ─── FAQs ─────────────────────────────────────────────────────────────────────

const FAQS = [
  {
    question: "What payment methods do you accept?",
    answer: "We accept cash, major credit/debit cards (Visa, Mastercard, American Express, Discover), and mobile payments (Apple Pay, Google Pay).",
    sortOrder: 1,
  },
  {
    question: "What is your return policy?",
    answer: "All items are sold as-is unless otherwise stated. We do not accept returns or exchanges. Please inspect items before purchase.",
    sortOrder: 2,
  },
  {
    question: "How often does your inventory change?",
    answer: "Our inventory changes daily! New merchandise arrives regularly, so there's always something new to discover. Follow us on social media for the latest arrivals.",
    sortOrder: 3,
  },
  {
    question: "What are pallet sales?",
    answer: "Pallet sales are bulk lots of merchandise from major retailers — think Home Depot, Costco, Target, Amazon and more. You buy an entire pallet at a deep discount. Pallets may contain a mix of conditions (new, like-new, open box, used). A manifest showing all items is provided when available.",
    sortOrder: 4,
  },
  {
    question: "Who buys pallets?",
    answer: "Pallet buyers include small business owners, resellers, flea market vendors, bargain hunters and families looking for great deals on household goods. No business license required — anyone can purchase!",
    sortOrder: 5,
  },
  {
    question: "What condition are the items in?",
    answer: "Items vary in condition. Each product lists its condition: Like New (minimal signs of use), Used - Good (shows use but fully functional), and Open Box (original packaging opened, item intact). All conditions are priced accordingly.",
    sortOrder: 6,
  },
  {
    question: "Do you have an online store / can I order online?",
    answer: "Currently we are an in-store only experience. Visit us at 2807 Lower Wetumpka Rd, Montgomery, AL 36110 to shop. You can browse our current inventory on this website and contact us to inquire about specific items.",
    sortOrder: 7,
  },
  {
    question: "What are your store hours?",
    answer: "We are open Tuesday–Friday 10:00 AM–6:00 PM, Saturday 11:00 AM–7:00 PM, and Sunday 11:00 AM–5:00 PM. We are closed on Mondays. Hours are subject to change on holidays.",
    sortOrder: 8,
  },
];

// ─── Sample Reviews (not shown publicly until admin approves) ─────────────────

const SAMPLE_REVIEWS = [
  {
    author: "Maria T.",
    rating: 5,
    body: "Amazing prices! I found a brand-new steam iron for less than half the retail price. The staff was super friendly and helpful. Will definitely be back!",
    source: "Google",
    isSample: true,
    isApproved: false,
  },
  {
    author: "James R.",
    rating: 5,
    body: "Best bargain store in Montgomery! Got a whole pallet of kitchen items for my Airbnb and saved hundreds of dollars. The manifest was accurate and everything was well organized.",
    source: "Google",
    isSample: true,
    isApproved: false,
  },
  {
    author: "DeShawn M.",
    rating: 4,
    body: "Great selection and the prices are unbeatable. I love that inventory changes regularly so there's always something new. The organization could be a little better but overall a fantastic value.",
    source: "Facebook",
    isSample: true,
    isApproved: false,
  },
];

// ─── Main seed function ───────────────────────────────────────────────────────

async function main() {
  const db = createDb();
  console.log("🌱 Seeding database…");

  // 1. Admin user
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env");
  }
  const hash = await bcrypt.hash(adminPassword, 12);
  await db.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "Admin",
      passwordHash: hash,
      role: UserRole.ADMIN,
      mustChangePassword: true,
    },
  });
  console.log(`  ✓ Admin user: ${adminEmail}`);

  // 2. Categories
  for (const cat of CATEGORIES) {
    await db.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: { ...cat, isActive: true },
    });
  }
  console.log(`  ✓ ${CATEGORIES.length} categories`);

  // 3. Business hours
  for (const h of DEFAULT_HOURS) {
    await db.businessHours.upsert({
      where: { dayOfWeek: h.dayOfWeek },
      update: h,
      create: h,
    });
  }
  console.log("  ✓ Business hours");

  // 4. Settings
  for (const [key, val] of Object.entries(SETTINGS)) {
    const value = typeof val === "string" ? val : JSON.stringify(val);
    await db.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
  console.log(`  ✓ ${Object.keys(SETTINGS).length} settings`);

  // 5. FAQs
  for (const faq of FAQS) {
    const existing = await db.fAQ.findFirst({ where: { question: faq.question } });
    if (!existing) {
      await db.fAQ.create({ data: { ...faq, isActive: true } });
    }
  }
  console.log(`  ✓ ${FAQS.length} FAQs`);

  // 6. Sample reviews
  for (const rev of SAMPLE_REVIEWS) {
    const existing = await db.review.findFirst({ where: { author: rev.author, isSample: true } });
    if (!existing) {
      await db.review.create({ data: rev });
    }
  }
  console.log(`  ✓ ${SAMPLE_REVIEWS.length} sample reviews (admin-flagged, hidden from public)`);

  // 7. Policy pages (defaults)
  const policyPages = [
    {
      slug: "privacy",
      title: "Privacy Policy",
      richText: "<p>Last updated: [DATE]. A1 Liquidation & Bargain Outlet respects your privacy. We collect only the information you provide through our contact forms and newsletter signup. We do not sell your personal information. For questions, contact us at the store.</p>",
    },
    {
      slug: "terms",
      title: "Terms of Service",
      richText: "<p>By visiting our store or website, you agree to these terms. All merchandise is sold as-is unless stated otherwise. Prices are subject to change without notice. We reserve the right to refuse service.</p>",
    },
    {
      slug: "store-policy",
      title: "Store Policy",
      richText: "<p><strong>All Sales Final.</strong> Items are sold as-is. No returns or exchanges unless an item was misrepresented. Condition descriptions are provided in good faith based on available information. Please inspect all items before purchase. We are not responsible for items once they leave the store.</p>",
    },
  ];
  for (const page of policyPages) {
    await db.page.upsert({
      where: { slug: page.slug },
      update: page,
      create: page,
    });
  }
  console.log("  ✓ Policy pages");

  // 8. Pallet CSV import
  const csvPath = join(__dirname, "data", "pallet-manifest.csv");
  let csvText: string;
  try {
    csvText = readFileSync(csvPath, "utf-8");
  } catch {
    console.warn("  ⚠  Pallet CSV not found at prisma/data/pallet-manifest.csv — skipping pallet import");
    console.warn("     Copy the CSV there and re-run seed to import pallets.");
    return;
  }

  const { palletGroups, errors } = parsePalletCsv(csvText);
  if (errors.length) {
    console.warn("  CSV warnings:");
    errors.slice(0, 10).forEach((e) => console.warn(`    - ${e}`));
  }

  // Find the "Storage & Organization" category for linking products
  const storageCat = await db.category.findUnique({ where: { slug: "storage" } });

  for (const [palletId, rows] of palletGroups) {
    const existing = await db.pallet.findUnique({ where: { palletId } });
    if (existing) {
      console.log(`  ↷  Pallet ${palletId} already exists — skipping`);
      continue;
    }

    const totals = palletTotals(rows);
    const lotId = rows[0]?.lotId ?? "";
    const theme = rows[0]?.sellerCategory ?? "General";

    const pallet = await db.pallet.create({
      data: {
        palletId,
        lotId,
        title: `Home Storage Pallet — ${palletId}`,
        theme,
        status: "AVAILABLE",
        unitCount: totals.unitCount,
        totalRetail: totals.totalRetail,
        a1Price: totals.totalA1,
        notes: `Lot: ${lotId}. ${totals.unitCount} units. Est. retail $${totals.totalRetail.toFixed(2)}.`,
      },
    });

    // Insert manifest items
    await db.palletItem.createMany({
      data: rows.map((r) => ({
        palletId: pallet.id,
        itemNumber: r.itemNumber,
        description: r.description,
        qty: r.qty,
        retailPrice: r.retailPrice,
        a1Price: r.a1Price,
        brand: r.brand || null,
        upc: r.upc || null,
        tcin: r.tcin || null,
        origin: r.origin || null,
        category: r.category || null,
        condition: r.condition || null,
        productClass: r.productClass || null,
        department: r.department || null,
        subcategory: r.subcategory || null,
        model: r.model || null,
      })),
    });

    // Promote all items as Products for the shop catalog
    if (storageCat) {
      const topItems = rows.filter((r) => r.a1Price > 0);

      for (const item of topItems) {
        const slug = `${item.itemNumber.toLowerCase()}-${item.description
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 40)}`;
        const existing = await db.product.findUnique({ where: { slug } });
        if (!existing) {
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
        }
      }
    }

    console.log(
      `  ✓ Pallet ${palletId}: ${totals.unitCount} units, retail $${totals.totalRetail.toFixed(2)}, A1 $${totals.totalA1.toFixed(2)} (${totals.savingsPct}% off)`
    );
  }

  console.log("\n✅ Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  });

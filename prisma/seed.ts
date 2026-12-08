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
  { name: "Clothing & Fashion",         slug: "clothing",     icon: "Shirt",          sortOrder: 4 },
  { name: "Toys & Kids' Products",      slug: "toys-kids",    icon: "Gamepad2",       sortOrder: 5 },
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
  phone:           "(000) 000-0000",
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
    answer: "Pallet sales are bulk lots of merchandise from major retailers — think Amazon, Target, Walmart and more. You buy an entire pallet at a deep discount. Pallets may contain a mix of conditions (new, like-new, open box, used). A manifest showing all items is provided when available.",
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
    answer: "We are open Monday–Saturday 9:00 AM–7:00 PM and Sunday 12:00 PM–5:00 PM. Hours are subject to change on holidays.",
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

// ─── Sample Products ──────────────────────────────────────────────────────────

const SAMPLE_PRODUCTS = [
  // Home & Kitchen
  { slug: "instant-pot-duo-7in1-6qt",        title: "Instant Pot Duo 7-in-1 Electric Pressure Cooker 6Qt",  brand: "Instant Pot",  category: "home-kitchen",  condition: "OPEN_BOX",  a1Price: 39.99,  retailPrice: 99.99,  isNewArrival: true,  isClearance: false },
  { slug: "ninja-foodi-air-fryer-5qt",        title: "Ninja Foodi 5-Qt Air Fryer with Broil Rack",           brand: "Ninja",        category: "home-kitchen",  condition: "OPEN_BOX",  a1Price: 49.99,  retailPrice: 129.99, isNewArrival: false, isClearance: false },
  { slug: "cuisinart-14pc-knife-set",         title: "Cuisinart 14-Piece Knife Block Set with Stainless",    brand: "Cuisinart",    category: "home-kitchen",  condition: "NEW",       a1Price: 24.99,  retailPrice: 79.99,  isNewArrival: true,  isClearance: false },
  { slug: "rubbermaid-42pc-container-set",    title: "Rubbermaid Brilliance 42-Piece Food Storage Set",      brand: "Rubbermaid",   category: "home-kitchen",  condition: "NEW",       a1Price: 19.99,  retailPrice: 54.99,  isNewArrival: false, isClearance: false },
  { slug: "lodge-cast-iron-skillet-12in",     title: "Lodge 12-Inch Pre-Seasoned Cast Iron Skillet",         brand: "Lodge",        category: "home-kitchen",  condition: "NEW",       a1Price: 18.99,  retailPrice: 49.99,  isNewArrival: false, isClearance: false },
  { slug: "cuisinart-coffee-maker-12cup",     title: "Cuisinart 12-Cup Programmable Coffee Maker",           brand: "Cuisinart",    category: "home-kitchen",  condition: "LIKE_NEW",  a1Price: 29.99,  retailPrice: 79.99,  isNewArrival: false, isClearance: true  },

  // Electronics
  { slug: "anker-20000mah-power-bank",        title: "Anker 20000mAh Portable Charger PowerCore",            brand: "Anker",        category: "electronics",   condition: "OPEN_BOX",  a1Price: 22.99,  retailPrice: 59.99,  isNewArrival: true,  isClearance: false },
  { slug: "jbl-flip-6-bluetooth-speaker",     title: "JBL Flip 6 Portable Waterproof Bluetooth Speaker",    brand: "JBL",          category: "electronics",   condition: "OPEN_BOX",  a1Price: 59.99,  retailPrice: 129.99, isNewArrival: true,  isClearance: false },
  { slug: "logitech-mx-master-3-mouse",       title: "Logitech MX Master 3 Advanced Wireless Mouse",         brand: "Logitech",     category: "electronics",   condition: "OPEN_BOX",  a1Price: 44.99,  retailPrice: 99.99,  isNewArrival: false, isClearance: false },
  { slug: "roku-streaming-stick-4k",          title: "Roku Streaming Stick 4K with Voice Remote",            brand: "Roku",         category: "electronics",   condition: "NEW",       a1Price: 19.99,  retailPrice: 49.99,  isNewArrival: false, isClearance: false },
  { slug: "samsung-65w-usbc-charger",         title: "Samsung 65W USB-C Super Fast Charging Adapter",        brand: "Samsung",      category: "electronics",   condition: "NEW",       a1Price: 12.99,  retailPrice: 39.99,  isNewArrival: false, isClearance: true  },
  { slug: "amazon-echo-dot-5th-gen",          title: "Amazon Echo Dot 5th Gen Smart Speaker with Alexa",     brand: "Amazon",       category: "electronics",   condition: "OPEN_BOX",  a1Price: 24.99,  retailPrice: 49.99,  isNewArrival: true,  isClearance: false },

  // Small Appliances
  { slug: "keurig-k-elite-coffee-maker",      title: "Keurig K-Elite Single Serve K-Cup Coffee Maker",       brand: "Keurig",       category: "appliances",    condition: "OPEN_BOX",  a1Price: 59.99,  retailPrice: 169.99, isNewArrival: true,  isClearance: false },
  { slug: "hamilton-beach-toaster-oven",      title: "Hamilton Beach 6-Slice Countertop Toaster Oven",       brand: "Hamilton Beach", category: "appliances",  condition: "OPEN_BOX",  a1Price: 29.99,  retailPrice: 79.99,  isNewArrival: false, isClearance: false },
  { slug: "black-decker-hand-mixer",          title: "BLACK+DECKER 5-Speed Hand Mixer with Storage Case",    brand: "BLACK+DECKER", category: "appliances",    condition: "NEW",       a1Price: 14.99,  retailPrice: 34.99,  isNewArrival: false, isClearance: false },
  { slug: "oster-blender-6cup",               title: "Oster 6-Cup Glass Jar 2-Speed Toggle Blender",         brand: "Oster",        category: "appliances",    condition: "LIKE_NEW",  a1Price: 17.99,  retailPrice: 44.99,  isNewArrival: false, isClearance: true  },
  { slug: "george-foreman-5serving-grill",    title: "George Foreman 5-Serving Classic Plate Electric Grill", brand: "George Foreman", category: "appliances", condition: "OPEN_BOX",  a1Price: 19.99,  retailPrice: 49.99,  isNewArrival: false, isClearance: false },

  // Clothing
  { slug: "levis-mens-511-slim-jeans-32x32",  title: "Levi's Men's 511 Slim Fit Jeans 32x32 Dark Wash",      brand: "Levi's",       category: "clothing",      condition: "NEW",       a1Price: 19.99,  retailPrice: 59.99,  isNewArrival: true,  isClearance: false },
  { slug: "champion-hoodie-mens-xl",          title: "Champion Powerblend Fleece Hoodie Men's XL Grey",       brand: "Champion",     category: "clothing",      condition: "NEW",       a1Price: 14.99,  retailPrice: 39.99,  isNewArrival: true,  isClearance: false },
  { slug: "nike-dri-fit-tshirt-pack-3",       title: "Nike Dri-FIT Men's Training T-Shirt 3-Pack Large",     brand: "Nike",         category: "clothing",      condition: "NEW",       a1Price: 24.99,  retailPrice: 59.99,  isNewArrival: false, isClearance: false },
  { slug: "columbia-womens-fleece-jacket-m",  title: "Columbia Women's Benton Springs Fleece Jacket Medium",  brand: "Columbia",     category: "clothing",      condition: "NEW",       a1Price: 29.99,  retailPrice: 79.99,  isNewArrival: false, isClearance: false },
  { slug: "hanes-6pack-mens-undershirt-xl",   title: "Hanes Men's 6-Pack ComfortSoft Crewneck Undershirts XL", brand: "Hanes",      category: "clothing",      condition: "NEW",       a1Price: 9.99,   retailPrice: 24.99,  isNewArrival: false, isClearance: true  },

  // Toys & Kids
  { slug: "lego-creator-3in1-set-500pcs",     title: "LEGO Creator 3-in-1 Deep Sea Creatures 500pcs",        brand: "LEGO",         category: "toys-kids",     condition: "NEW",       a1Price: 19.99,  retailPrice: 49.99,  isNewArrival: true,  isClearance: false },
  { slug: "nerf-elite-20-blaster",            title: "Nerf Elite 2.0 Commander RD-6 Blaster with 12 Darts",  brand: "Nerf",         category: "toys-kids",     condition: "NEW",       a1Price: 9.99,   retailPrice: 24.99,  isNewArrival: false, isClearance: false },
  { slug: "play-doh-10pack-compound",         title: "Play-Doh 10-Pack of Colors Non-Toxic Modeling Compound", brand: "Play-Doh",   category: "toys-kids",     condition: "NEW",       a1Price: 7.99,   retailPrice: 17.99,  isNewArrival: false, isClearance: false },
  { slug: "melissa-doug-wooden-blocks-set",   title: "Melissa & Doug Deluxe Wooden Building Blocks Set 100pc", brand: "Melissa & Doug", category: "toys-kids", condition: "OPEN_BOX",  a1Price: 14.99,  retailPrice: 39.99,  isNewArrival: false, isClearance: true  },
  { slug: "hot-wheels-20car-gift-pack",       title: "Hot Wheels 20-Car Gift Pack Assorted Die-Cast Vehicles", brand: "Hot Wheels", category: "toys-kids",     condition: "NEW",       a1Price: 12.99,  retailPrice: 29.99,  isNewArrival: true,  isClearance: false },

  // Beauty & Personal Care
  { slug: "revlon-one-step-hair-dryer-brush", title: "Revlon One-Step Volumizer Plus 2.0 Hair Dryer Brush",  brand: "Revlon",       category: "beauty",        condition: "OPEN_BOX",  a1Price: 29.99,  retailPrice: 79.99,  isNewArrival: true,  isClearance: false },
  { slug: "oral-b-io-series-3-toothbrush",    title: "Oral-B iO Series 3 Rechargeable Electric Toothbrush",  brand: "Oral-B",       category: "beauty",        condition: "OPEN_BOX",  a1Price: 34.99,  retailPrice: 99.99,  isNewArrival: false, isClearance: false },
  { slug: "neutrogena-skincare-gift-set",     title: "Neutrogena Daily Skincare Gift Set 5-Piece",            brand: "Neutrogena",   category: "beauty",        condition: "NEW",       a1Price: 12.99,  retailPrice: 34.99,  isNewArrival: false, isClearance: false },
  { slug: "conair-hair-straightener-1in",     title: "Conair Double Ceramic 1-Inch Hair Straightening Iron",  brand: "Conair",       category: "beauty",        condition: "OPEN_BOX",  a1Price: 14.99,  retailPrice: 39.99,  isNewArrival: false, isClearance: true  },
  { slug: "dove-bodywash-5pack-shea-butter",  title: "Dove Body Wash 5-Pack Shea Butter 22oz Each",           brand: "Dove",         category: "beauty",        condition: "NEW",       a1Price: 19.99,  retailPrice: 44.99,  isNewArrival: true,  isClearance: false },

  // Tools & Hardware
  { slug: "dewalt-20v-drill-driver-kit",      title: "DEWALT 20V MAX Cordless Drill/Driver Kit with Battery", brand: "DEWALT",       category: "tools",         condition: "OPEN_BOX",  a1Price: 69.99,  retailPrice: 159.99, isNewArrival: true,  isClearance: false },
  { slug: "stanley-50pc-mechanics-set",       title: "Stanley 50-Piece Mechanics Tool Set with Case",         brand: "Stanley",      category: "tools",         condition: "NEW",       a1Price: 29.99,  retailPrice: 79.99,  isNewArrival: false, isClearance: false },
  { slug: "ryobi-18v-circular-saw",           title: "Ryobi 18V ONE+ 6-1/2 in. Cordless Circular Saw",       brand: "Ryobi",        category: "tools",         condition: "OPEN_BOX",  a1Price: 39.99,  retailPrice: 89.99,  isNewArrival: false, isClearance: false },
  { slug: "irwin-10pc-screwdriver-set",       title: "Irwin 10-Piece ProTouch Screwdriver Set",               brand: "Irwin",        category: "tools",         condition: "NEW",       a1Price: 12.99,  retailPrice: 29.99,  isNewArrival: false, isClearance: false },
  { slug: "werner-6ft-fiberglass-ladder",     title: "Werner 6 ft. Fiberglass Step Ladder 225 lb. Capacity", brand: "Werner",       category: "tools",         condition: "LIKE_NEW",  a1Price: 39.99,  retailPrice: 89.99,  isNewArrival: false, isClearance: true  },

  // Furniture & Home Decor
  { slug: "mainstays-3shelf-bookcase-white",  title: "Mainstays 3-Shelf Bookcase in White Finish",            brand: "Mainstays",    category: "furniture",     condition: "NEW",       a1Price: 24.99,  retailPrice: 59.99,  isNewArrival: true,  isClearance: false },
  { slug: "better-homes-throw-pillow-set2",   title: "Better Homes & Gardens Throw Pillow Set of 2 18x18in", brand: "Better Homes", category: "furniture",     condition: "NEW",       a1Price: 9.99,   retailPrice: 24.99,  isNewArrival: false, isClearance: false },
  { slug: "flash-furniture-folding-table-6ft",title: "Flash Furniture 6-Foot Fold-In-Half Folding Table",    brand: "Flash Furniture", category: "furniture",  condition: "OPEN_BOX",  a1Price: 44.99,  retailPrice: 99.99,  isNewArrival: false, isClearance: false },
  { slug: "threshold-area-rug-5x7-grey",      title: "Threshold Area Rug 5x7 ft Distressed Grey",            brand: "Threshold",    category: "furniture",     condition: "NEW",       a1Price: 29.99,  retailPrice: 79.99,  isNewArrival: false, isClearance: true  },

  // Seasonal
  { slug: "coleman-6person-instant-tent",     title: "Coleman 6-Person Instant Cabin Tent with Carry Bag",   brand: "Coleman",      category: "seasonal",      condition: "OPEN_BOX",  a1Price: 69.99,  retailPrice: 179.99, isNewArrival: true,  isClearance: false },
  { slug: "igloo-54qt-cooler-blue",           title: "Igloo 54 Qt. Wheeled Cooler Blue",                     brand: "Igloo",        category: "seasonal",      condition: "OPEN_BOX",  a1Price: 29.99,  retailPrice: 69.99,  isNewArrival: false, isClearance: false },
  { slug: "solar-led-string-lights-100ct",    title: "Solar Powered LED String Lights 100-Count Warm White",  brand: "Generic",      category: "seasonal",      condition: "NEW",       a1Price: 9.99,   retailPrice: 24.99,  isNewArrival: true,  isClearance: false },
  { slug: "outdoor-folding-chair-2pack",      title: "Outdoor Portable Folding Camping Chair 2-Pack",         brand: "Generic",      category: "seasonal",      condition: "NEW",       a1Price: 19.99,  retailPrice: 49.99,  isNewArrival: false, isClearance: false },

  // Bin Sales
  { slug: "bin-sale-mixed-household-lot-a",   title: "Mixed Household Essentials Bin Lot A",                  brand: null,           category: "bin-sales",     condition: "GOOD",      a1Price: 5.00,   retailPrice: 25.00,  isNewArrival: true,  isClearance: false },
  { slug: "bin-sale-kids-toys-lot-b",         title: "Kids Toys & Games Bin Lot B",                           brand: null,           category: "bin-sales",     condition: "GOOD",      a1Price: 3.00,   retailPrice: 20.00,  isNewArrival: false, isClearance: false },
  { slug: "bin-sale-clothing-accessories-c",  title: "Clothing & Accessories Bin Lot C",                      brand: null,           category: "bin-sales",     condition: "GOOD",      a1Price: 3.00,   retailPrice: 15.00,  isNewArrival: false, isClearance: false },
  { slug: "bin-sale-electronics-accessories", title: "Electronics Accessories Bin Lot D",                     brand: null,           category: "bin-sales",     condition: "FAIR",      a1Price: 1.00,   retailPrice: 10.00,  isNewArrival: false, isClearance: true  },

  // Clearance
  { slug: "clearance-oster-waffle-maker",     title: "Oster Belgian Waffle Maker Non-Stick Plates",           brand: "Oster",        category: "clearance",     condition: "OPEN_BOX",  a1Price: 9.99,   retailPrice: 29.99,  isNewArrival: false, isClearance: true  },
  { slug: "clearance-sunbeam-heating-pad",    title: "Sunbeam Standard XpressHeat Heating Pad 12x15 in",     brand: "Sunbeam",      category: "clearance",     condition: "OPEN_BOX",  a1Price: 7.99,   retailPrice: 24.99,  isNewArrival: false, isClearance: true  },
  { slug: "clearance-braun-mens-shaver",      title: "Braun Series 3 Foil Electric Shaver Men's",             brand: "Braun",        category: "clearance",     condition: "LIKE_NEW",  a1Price: 19.99,  retailPrice: 59.99,  isNewArrival: false, isClearance: true  },

  // Storage & Organization
  { slug: "sterilite-66qt-storage-bin-clear", title: "Sterilite 66 Qt Clear Storage Bin with Gray Lid",      brand: "Sterilite",    category: "storage",       condition: "NEW",       a1Price: 7.99,   retailPrice: 17.99,  isNewArrival: true,  isClearance: false },
  { slug: "iris-usa-weathertight-box-32qt",   title: "IRIS USA 32 Qt WeatherTight Storage Box 4-Pack",        brand: "IRIS USA",     category: "storage",       condition: "NEW",       a1Price: 19.99,  retailPrice: 44.99,  isNewArrival: false, isClearance: false },
  { slug: "closetmaid-5tier-shelf-organizer",  title: "ClosetMaid 5-Tier Wire Shelving Rack White 36in Wide",  brand: "ClosetMaid",   category: "storage",       condition: "OPEN_BOX",  a1Price: 29.99,  retailPrice: 69.99,  isNewArrival: false, isClearance: false },
  { slug: "whitmor-6drawer-rolling-cart",     title: "Whitmor 6-Drawer Rolling Storage Cart White",           brand: "Whitmor",      category: "storage",       condition: "NEW",       a1Price: 24.99,  retailPrice: 59.99,  isNewArrival: true,  isClearance: false },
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

  // 3. Sample products
  const categoryMap = new Map(
    (await db.category.findMany({ select: { id: true, slug: true } })).map((c) => [c.slug, c.id])
  );
  let productCount = 0;
  for (const p of SAMPLE_PRODUCTS) {
    const categoryId = categoryMap.get(p.category);
    if (!categoryId) continue;
    await db.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: p.title,
        brand: p.brand ?? null,
        condition: p.condition,
        a1Price: p.a1Price,
        retailPrice: p.retailPrice,
        categoryId,
        status: "ACTIVE",
        isNewArrival: p.isNewArrival,
        isClearance: p.isClearance,
        qty: 1,
      },
    });
    productCount++;
  }
  console.log(`  ✓ ${productCount} sample products`);

  // 5. Business hours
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

    // Promote top-qty items as Products for the shop catalog
    if (storageCat) {
      const topItems = rows
        .filter((r) => r.qty >= 2 && r.a1Price > 0)
        .slice(0, 20);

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

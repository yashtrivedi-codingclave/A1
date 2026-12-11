import { isCloudinaryImageUrl } from "./storefront-images";
import type { SpreadsheetRow } from "./spreadsheet";
import { parseCurrencyString } from "./utils";

export const PRODUCT_SAMPLE_HEADERS = [
  "title",
  "category",
  "retailPrice",
  "A1LB Price",
  "qty",
  "brand",
  "condition",
  "status",
  "description",
  "upc",
  "isFeatured",
  "isClearance",
  "imageUrl",
];

export const PRODUCT_SAMPLE_ROWS: Array<Array<string | number | boolean>> = [
  [
    "Apple AirPods Pro (2nd Gen)",
    "Electronics",
    249.0,
    129.0,
    6,
    "Apple",
    "NEW",
    "ACTIVE",
    "Factory sealed wireless earbuds with MagSafe charging case.",
    "194253397168",
    true,
    false,
    "",
  ],
  [
    "DeWalt 20V MAX Cordless Drill Kit",
    "Tools & Hardware",
    179.0,
    89.0,
    4,
    "DeWalt",
    "OPEN_BOX",
    "ACTIVE",
    "20V lithium-ion drill/driver with battery and charger.",
    "885911548229",
    false,
    true,
    "",
  ],
];

export type ParsedProductRow = {
  rowNumber: number;
  title: string;
  slug?: string;
  category: string;
  retailPrice: number;
  a1Price: number;
  qty: number;
  brand: string | null;
  condition: string | null;
  status: "ACTIVE" | "DRAFT" | "SOLD_OUT" | "ARCHIVED";
  description: string | null;
  model: string | null;
  upc: string | null;
  tcin: string | null;
  subcategory: string | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isClearance: boolean;
  imageUrl: string | null;
  imageWarning?: string;
};

const HEADER_ALIASES: Record<string, keyof ParsedProductRow | "ignore"> = {
  id: "ignore",
  updatedat: "ignore",
  title: "title",
  "product name": "title",
  "item description": "title",
  name: "title",
  slug: "slug",
  category: "category",
  "seller category": "category",
  department: "category",
  "retail price": "retailPrice",
  retailprice: "retailPrice",
  retail: "retailPrice",
  msrp: "retailPrice",
  "a1lb price": "a1Price",
  a1lbprice: "a1Price",
  a1lb: "a1Price",
  "a1 price": "a1Price",
  a1price: "a1Price",
  price: "a1Price",
  "sale price": "a1Price",
  qty: "qty",
  quantity: "qty",
  stock: "qty",
  brand: "brand",
  condition: "condition",
  "optoro condition": "condition",
  status: "status",
  description: "description",
  model: "model",
  upc: "upc",
  tcin: "tcin",
  subcategory: "subcategory",
  isfeatured: "isFeatured",
  featured: "isFeatured",
  isnewarrival: "isNewArrival",
  "new arrival": "isNewArrival",
  isclearance: "isClearance",
  clearance: "isClearance",
  imageurl: "imageUrl",
  "image url": "imageUrl",
  image: "imageUrl",
};

function normalizeHeader(raw: string): string {
  return raw.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

function parseBool(value: string | undefined): boolean {
  if (!value) return false;
  return ["true", "1", "yes", "y"].includes(value.trim().toLowerCase());
}

function parseStatus(value: string | undefined): "ACTIVE" | "DRAFT" | "SOLD_OUT" | "ARCHIVED" {
  const upper = value?.trim().toUpperCase().replace(/\s+/g, "_");
  if (upper === "DRAFT" || upper === "SOLD_OUT" || upper === "ARCHIVED") return upper;
  return "ACTIVE";
}

export function slugifyText(value: string): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "product";
}

export function parseProductSpreadsheetRows(rawRows: SpreadsheetRow[]): {
  products: ParsedProductRow[];
  errors: string[];
} {
  const products: ParsedProductRow[] = [];
  const errors: string[] = [];

  rawRows.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const mapped: Record<string, string> = {};

    for (const [key, val] of Object.entries(raw)) {
      const normalized = normalizeHeader(key);
      const compact = normalized.replace(/\s+/g, "");
      const target = HEADER_ALIASES[normalized] ?? HEADER_ALIASES[compact];
      if (!target || target === "ignore") continue;
      if (!mapped[target] && val) mapped[target] = val.trim();
    }

    const title = mapped.title?.trim() ?? "";
    if (!title || title.length < 2) {
      errors.push(`Row ${rowNumber}: Missing or too short "title" — skipped.`);
      return;
    }

    const retailPrice = parseCurrencyString(mapped.retailPrice ?? "");
    const a1PriceRaw = parseCurrencyString(mapped.a1Price ?? "");
    const a1Price = a1PriceRaw > 0 ? a1PriceRaw : retailPrice;
    const finalRetail = retailPrice > 0 ? retailPrice : a1Price;

    if (a1Price <= 0 && finalRetail <= 0) {
      errors.push(`Row ${rowNumber} ("${title}"): Missing valid "a1Price" or "retailPrice" — skipped.`);
      return;
    }

    const qty = Math.max(0, Number.parseInt(mapped.qty ?? "1", 10) || 1);
    const rawSlug = mapped.slug ? slugifyText(mapped.slug) : undefined;
    const rawImageUrl = mapped.imageUrl?.trim() || null;
    const validImageUrl = isCloudinaryImageUrl(rawImageUrl) ? rawImageUrl : null;
    const imageWarning =
      rawImageUrl && !validImageUrl
        ? "Ignored non-Cloudinary imageUrl (upload photos via Media or Product Edit)."
        : undefined;

    if (imageWarning) {
      errors.push(`Row ${rowNumber} ("${title}"): ${imageWarning}`);
    }

    products.push({
      rowNumber,
      title: title.slice(0, 300),
      slug: rawSlug,
      category: mapped.category?.trim() || "General",
      retailPrice: finalRetail,
      a1Price,
      qty,
      brand: mapped.brand?.trim().slice(0, 100) || null,
      condition: mapped.condition?.trim().slice(0, 50) || "NEW",
      status: parseStatus(mapped.status),
      description: mapped.description?.trim().slice(0, 5000) || null,
      model: mapped.model?.trim().slice(0, 100) || null,
      upc: mapped.upc?.trim().slice(0, 50) || null,
      tcin: mapped.tcin?.trim().slice(0, 50) || null,
      subcategory: mapped.subcategory?.trim().slice(0, 100) || null,
      isFeatured: parseBool(mapped.isFeatured),
      isNewArrival: parseBool(mapped.isNewArrival),
      isClearance: parseBool(mapped.isClearance),
      imageUrl: validImageUrl,
      imageWarning,
    });
  });

  return { products, errors };
}

export const PALLET_SAMPLE_HEADERS = [
  "Item #",
  "Pallet ID",
  "Lot ID",
  "Seller Category",
  "Item Description",
  "Qty",
  "Retail Price",
  "A1LB Price",
  "Brand",
  "Condition",
  "UPC",
];

export const PALLET_SAMPLE_ROWS: Array<Array<string | number | boolean>> = [
  [
    "1",
    "PLT-1001",
    "LOT-2026-A",
    "Electronics",
    "Mixed Bluetooth Headphones & Smart Home Accessories",
    10,
    "$49.99",
    "$19.99",
    "Mixed",
    "OPEN_BOX",
    "012345678905",
  ],
  [
    "2",
    "PLT-1001",
    "LOT-2026-A",
    "Electronics",
    "USB-C Fast Charging Dock",
    15,
    "$29.99",
    "$9.99",
    "Anker",
    "NEW",
    "194644098765",
  ],
];


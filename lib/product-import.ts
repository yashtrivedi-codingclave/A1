import type { SpreadsheetRow } from "./spreadsheet";
import { normalizeProductCode } from "./product-code";
import { parseCurrencyString } from "./utils";

export const MAX_IMAGES_PER_PRODUCT = 10;

export const PRODUCT_SAMPLE_HEADERS = [
  "productCode",
  "title",
  "category",
  "subcategory",
  "retailPrice",
  "A1LB Price",
  "qty",
  "brand",
  "model",
  "condition",
  "status",
  "description",
  "upc",
  "isFeatured",
  "isNewArrival",
  "isClearance",
  "images",
];

export const PRODUCT_SAMPLE_ROWS: Array<Array<string | number | boolean>> = [
  [
    "",
    "Apple AirPods Pro (2nd Gen)",
    "Electronics",
    "Audio",
    249.0,
    129.0,
    6,
    "Apple",
    "MTJV3LL/A",
    "NEW",
    "ACTIVE",
    "Factory sealed wireless earbuds with MagSafe charging case.",
    "194253397168",
    true,
    true,
    false,
    "https://res.cloudinary.com/pjszdkk9/image/upload/v1796983888/a1liquidation/storefront/placeholder-product.svg",
  ],
  [
    "",
    "DeWalt 20V MAX Cordless Drill Kit",
    "Tools & Hardware",
    "Power Tools",
    179.0,
    89.0,
    4,
    "DeWalt",
    "DCD771C2",
    "OPEN_BOX",
    "ACTIVE",
    "20V lithium-ion drill/driver with battery and charger.",
    "885911548229",
    false,
    false,
    true,
    "https://res.cloudinary.com/pjszdkk9/image/upload/v1796983888/a1liquidation/storefront/placeholder-product.svg, https://res.cloudinary.com/pjszdkk9/image/upload/v1796983888/a1liquidation/storefront/placeholder-product.svg",
  ],
];

export type ImageRef = {
  kind: "url" | "filename";
  value: string;
};

export type ParsedProductRow = {
  rowNumber: number;
  productCode?: string | null;
  title: string;
  slug?: string;
  category: string;
  subcategory: string | null;
  retailPrice: number;
  a1Price: number;
  qty: number;
  brand: string | null;
  model: string | null;
  upc: string | null;
  tcin: string | null;
  condition: string | null;
  status: "ACTIVE" | "DRAFT" | "SOLD_OUT" | "ARCHIVED";
  description: string | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isClearance: boolean;
  isDealOfDay: boolean;
  seoTitle: string | null;
  seoDesc: string | null;
  imageRefs: ImageRef[];
};

const HEADER_ALIASES: Record<string, keyof ParsedProductRow | "images" | "ignore"> = {
  id: "ignore",
  updatedat: "ignore",
  __rownumber: "ignore",
  productcode: "productCode",
  "product code": "productCode",
  code: "productCode",
  sku: "productCode",
  "home depot sku": "productCode",
  "costco item #": "productCode",
  "costco item number": "productCode",
  "item #": "productCode",
  "item number": "productCode",
  itemnumber: "productCode",
  title: "title",
  "product name": "title",
  "item description": "title",
  name: "title",
  slug: "slug",
  category: "category",
  "seller category": "category",
  department: "category",
  subcategory: "subcategory",
  "sub category": "subcategory",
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
  model: "model",
  upc: "upc",
  tcin: "tcin",
  condition: "condition",
  "optoro condition": "condition",
  status: "status",
  description: "description",
  isfeatured: "isFeatured",
  featured: "isFeatured",
  isnewarrival: "isNewArrival",
  "new arrival": "isNewArrival",
  isclearance: "isClearance",
  clearance: "isClearance",
  isdealoftheday: "isDealOfDay",
  isdealofday: "isDealOfDay",
  "deal of day": "isDealOfDay",
  seotitle: "seoTitle",
  "seo title": "seoTitle",
  seodesc: "seoDesc",
  "seo description": "seoDesc",
  images: "images",
  image: "images",
  imageurl: "images",
  "image url": "images",
  imageurls: "images",
  "image urls": "images",
  "image links": "images",
  imagelinks: "images",
  photos: "images",
  "photo urls": "images",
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

export function importTitleKey(title: string): string {
  return title.trim().slice(0, 300).trim().toLowerCase();
}

/**
 * Splits a cell containing one or more comma-separated image URLs or filenames.
 * Preserves internal commas inside Cloudinary transform segments while splitting between URLs/files.
 */
export function parseCommaSeparatedImages(raw: string | undefined): {
  refs: ImageRef[];
  warnings: string[];
} {
  if (!raw?.trim()) return { refs: [], warnings: [] };

  const rawParts = raw
    .split(/,(?=\s*(?:https?:\/\/|[^\s,/]+\.(?:jpe?g|png|webp|avif|gif)(?:\s*,|\s*$)))/i)
    .flatMap((chunk) => (/^https?:\/\//i.test(chunk.trim()) ? [chunk] : chunk.split(",")))
    .map((part) => part.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);

  const refs: ImageRef[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();

  for (const part of rawParts) {
    if (refs.length >= MAX_IMAGES_PER_PRODUCT) {
      warnings.push(`Only the first ${MAX_IMAGES_PER_PRODUCT} images were kept.`);
      break;
    }

    if (/^https?:\/\//i.test(part)) {
      try {
        new URL(part);
        if (!seen.has(part)) {
          seen.add(part);
          refs.push({ kind: "url", value: part });
        }
      } catch {
        warnings.push(`Invalid image URL "${part}" skipped.`);
      }
    } else if (/^[^/\\]+\.(jpe?g|png|webp|avif|gif)$/i.test(part)) {
      const lower = part.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        refs.push({ kind: "filename", value: part });
      }
    } else {
      warnings.push(`Unrecognized image value "${part}" (use https:// URL or filename like photo.jpg).`);
    }
  }

  return { refs, warnings };
}

export function parseProductSpreadsheetRows(rawRows: SpreadsheetRow[]): {
  products: ParsedProductRow[];
  errors: string[];
} {
  const products: ParsedProductRow[] = [];
  const errors: string[] = [];

  rawRows.forEach((raw, idx) => {
    const rowNumber = Number(raw.__rowNumber) || idx + 2;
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
      errors.push(`Row ${rowNumber} ("${title}"): Missing valid "A1LB Price" or "retailPrice" — skipped.`);
      return;
    }

    const qty = Math.max(0, Number.parseInt(mapped.qty ?? "1", 10) || 1);
    const rawSlug = mapped.slug ? slugifyText(mapped.slug) : undefined;
    const { refs: imageRefs, warnings: imageWarnings } = parseCommaSeparatedImages(mapped.images);
    for (const warning of imageWarnings) {
      errors.push(`Row ${rowNumber} ("${title}"): ${warning}`);
    }

    products.push({
      rowNumber,
      productCode: normalizeProductCode(mapped.productCode),
      title: title.slice(0, 300),
      slug: rawSlug,
      category: mapped.category?.trim() || "General",
      subcategory: mapped.subcategory?.trim().slice(0, 100) || null,
      retailPrice: finalRetail,
      a1Price,
      qty,
      brand: mapped.brand?.trim().slice(0, 100) || null,
      model: mapped.model?.trim().slice(0, 100) || null,
      upc: mapped.upc?.trim().slice(0, 50) || null,
      tcin: mapped.tcin?.trim().slice(0, 50) || null,
      condition: mapped.condition?.trim().slice(0, 50) || "NEW",
      status: parseStatus(mapped.status),
      description: mapped.description?.trim().slice(0, 5000) || null,
      isFeatured: parseBool(mapped.isFeatured),
      isNewArrival: parseBool(mapped.isNewArrival),
      isClearance: parseBool(mapped.isClearance),
      isDealOfDay: parseBool(mapped.isDealOfDay),
      seoTitle: mapped.seoTitle?.trim().slice(0, 120) || null,
      seoDesc: mapped.seoDesc?.trim().slice(0, 320) || null,
      imageRefs,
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

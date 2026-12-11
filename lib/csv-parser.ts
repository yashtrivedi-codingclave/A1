/**
 * CSV import logic for the supplier pallet manifest format.
 * Columns: Item #, Seller Category, Item Description, Qty, Retail Price,
 *   A1 Price, Brand, UPC, TCIN, Origin, Category, Condition, Product Class,
 *   Category Code, Division, Department, Optoro Condition, Pallet ID,
 *   Subcategory, Model, Lot ID
 */

import Papa from "papaparse";
import { parseCurrencyString } from "./utils";

export type RawRow = {
  itemNumber: string;
  sellerCategory: string;
  description: string;
  qty: number;
  retailPrice: number;
  a1Price: number;
  brand: string;
  upc: string;      // kept as string
  tcin: string;     // kept as string
  origin: string;
  category: string;
  condition: string;
  productClass: string;
  categoryCode: string;
  division: string;
  department: string;
  opotroCondition: string;
  palletId: string;
  subcategory: string;
  model: string;
  lotId: string;
};

export type ParseResult = {
  rows: RawRow[];
  palletGroups: Map<string, RawRow[]>;
  errors: string[];
};

/** Normalize a header string (trim + lowercase for matching) */
function h(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Map raw CSV headers (case/space insensitive) to field names */
const HEADER_MAP: Record<string, keyof RawRow> = {
  "item #":          "itemNumber",
  "seller category": "sellerCategory",
  "item description": "description",
  qty:               "qty",
  "retail price":    "retailPrice",
  "a1 price":        "a1Price",
  "a1lb price":      "a1Price",
  a1lb:              "a1Price",
  brand:             "brand",
  upc:               "upc",
  tcin:              "tcin",
  origin:            "origin",
  category:          "category",
  condition:         "condition",
  "product class":   "productClass",
  "category code":   "categoryCode",
  division:          "division",
  department:        "department",
  "optoro condition":"opotroCondition",
  "pallet id":       "palletId",
  subcategory:       "subcategory",
  model:             "model",
  "lot id":          "lotId",
};

export function parsePalletCsv(csvText: string): ParseResult {
  const errors: string[] = [];

  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(), // keep original casing for now
  });

  if (result.errors.length) {
    errors.push(...result.errors.map((e) => `Row ${e.row}: ${e.message}`));
  }

  const rows: RawRow[] = [];

  for (const raw of result.data) {
    // Skip summary/total rows (empty Item #)
    const itemNum = Object.entries(raw).find(
      ([k]) => h(k) === "item #"
    )?.[1]?.trim();
    if (!itemNum) continue;

    // Build normalized row
    const row: Partial<RawRow> = {};
    for (const [rawKey, rawVal] of Object.entries(raw)) {
      const field = HEADER_MAP[h(rawKey)];
      if (!field) continue;
      const val = rawVal?.trim() ?? "";

      if (field === "qty") {
        row.qty = parseInt(val) || 1;
      } else if (field === "retailPrice" || field === "a1Price") {
        (row as Record<string, number>)[field] = parseCurrencyString(val);
      } else {
        // UPC/TCIN might be parsed as float by Excel — keep as string
        (row as Record<string, string>)[field] = val;
      }
    }

    // Validation
    if (!row.palletId) {
      errors.push(`Row with item ${itemNum}: missing Pallet ID — skipped`);
      continue;
    }
    if ((row.a1Price ?? 0) > (row.retailPrice ?? 0) && (row.retailPrice ?? 0) > 0) {
      errors.push(
        `Warning: Item ${itemNum} A1LB price ($${row.a1Price}) > Retail price ($${row.retailPrice})`
      );
    }

    rows.push(row as RawRow);
  }

  // Group by pallet ID
  const palletGroups = new Map<string, RawRow[]>();
  for (const row of rows) {
    const group = palletGroups.get(row.palletId) ?? [];
    group.push(row);
    palletGroups.set(row.palletId, group);
  }

  return { rows, palletGroups, errors };
}

/** Compute pallet totals from its rows */
export function palletTotals(rows: RawRow[]): {
  unitCount: number;
  totalRetail: number;
  totalA1: number;
  savingsPct: number;
} {
  const unitCount = rows.reduce((s, r) => s + r.qty, 0);
  const totalRetail = rows.reduce((s, r) => s + r.retailPrice * r.qty, 0);
  const totalA1 = rows.reduce((s, r) => s + r.a1Price * r.qty, 0);
  const savingsPct =
    totalRetail > 0 ? Math.round(((totalRetail - totalA1) / totalRetail) * 100) : 0;
  return { unitCount, totalRetail, totalA1, savingsPct };
}

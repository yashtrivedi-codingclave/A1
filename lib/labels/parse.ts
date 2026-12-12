import type { SpreadsheetRow } from "@/lib/spreadsheet";
import { MAX_LABELS_PER_JOB, type LabelRow } from "@/lib/labels/layout";

/** Columns of the downloadable Excel template. */
export const LABEL_TEMPLATE_HEADERS = ["Product Code", "Department", "Retail Price", "A1LB Price", "Copies"] as const;
export const LABEL_TEMPLATE_SAMPLE: Array<Array<string | number>> = [
  ["1001", "Home & Kitchen", 19.99, 14.99, 1],
  ["1002", "Electronics", 39.99, 24.99, 2],
  ["1003", "Tools", 16.99, 11.99, 1],
];

type Field = "code" | "dep" | "retail" | "price" | "copies" | "title";

/** Accepted spreadsheet header names (case, spaces and punctuation are ignored). */
const ALIASES: Record<Field, string[]> = {
  code: ["productcode", "code", "sku", "item", "itemnumber", "item#", "itemno", "id", "barcode", "upc"],
  dep: ["department", "dep", "dept", "category"],
  retail: ["retailprice", "retail", "msrp", "theirprice", "listprice"],
  price: ["a1lbprice", "a1price", "ourprice", "a1liquidationprice", "saleprice", "price"],
  copies: ["copies", "labels", "labelcount", "qty", "quantity", "count"],
  title: ["title", "name", "productname", "description", "itemdescription", "product"],
};

export function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9#]/g, "");
}

export function parseMoney(value: string | number | null | undefined): number | null {
  if (value == null) return null;
  const text = String(value).replace(/[$,\s]/g, "");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : null;
}

function findHeader(headers: string[], field: Field): string | undefined {
  const normalized = headers.map((header) => [header, normalizeHeader(header)] as const);
  for (const alias of ALIASES[field]) {
    const match = normalized.find(([, key]) => key === alias);
    if (match) return match[0];
  }
  return undefined;
}

export interface ParsedLabelSheet {
  rows: LabelRow[];
  errors: string[];
  warnings: string[];
  /** Header names that were recognised, for showing the user what was matched. */
  matched: Partial<Record<Field, string>>;
}

export function rowsFromSpreadsheet(sheetRows: SpreadsheetRow[]): ParsedLabelSheet {
  const errors: string[] = [];
  const warnings: string[] = [];
  const headers = Array.from(new Set(sheetRows.flatMap((row) => Object.keys(row)))).filter((header) => header !== "__rowNumber");

  const matched: ParsedLabelSheet["matched"] = {};
  for (const field of Object.keys(ALIASES) as Field[]) {
    const header = findHeader(headers, field);
    if (header) matched[field] = header;
  }

  if (!matched.price) {
    errors.push('Could not find a price column. Add a column named "A1LB Price" (or "A1 Price", "Our Price", "Price").');
    return { rows: [], errors, warnings, matched };
  }
  if (!matched.dep) warnings.push('No "Department" column found, so "Dep:" will be blank.');
  if (!matched.retail) warnings.push('No "Retail Price" column found, so retail prices will print as "—".');

  const rows: LabelRow[] = [];
  sheetRows.forEach((raw, index) => {
    const rowNumber = Number(raw.__rowNumber) || index + 2;
    const get = (field: Field) => (matched[field] ? (raw[matched[field]!] ?? "").trim() : "");

    const price = parseMoney(get("price"));
    if (price == null) {
      errors.push(`Row ${rowNumber}: missing or invalid A1LB price, skipped.`);
      return;
    }

    const retailText = get("retail");
    const retail = parseMoney(retailText);
    if (retailText && retail == null) warnings.push(`Row ${rowNumber}: retail price "${retailText}" is not a number.`);

    const copiesText = get("copies");
    const copies = copiesText ? Math.floor(Number(copiesText)) : 1;
    if (!Number.isFinite(copies) || copies < 1) {
      warnings.push(`Row ${rowNumber}: copies "${copiesText}" is invalid, using 1.`);
    }

    rows.push({
      id: `row-${rowNumber}-${index}`,
      code: get("code") || (matched.title ? get("title").slice(0, 20) : ""),
      dep: get("dep"),
      retail,
      price,
      copies: Number.isFinite(copies) && copies >= 1 ? Math.min(copies, MAX_LABELS_PER_JOB) : 1,
    });
  });

  if (rows.length === 0 && errors.length === 0) errors.push("The file has no data rows.");
  return { rows, errors, warnings, matched };
}

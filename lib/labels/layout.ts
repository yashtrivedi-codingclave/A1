/**
 * Label sheet maths: 2" x 1" labels on 8.5" x 11" US Letter paper.
 * All sizes are in inches; the print CSS uses the `in` unit so a printer at 100% scale is exact.
 */

/** Default label look: gray background, black text. Both can be changed in the admin panel. */
export const DEFAULT_BACKGROUND = "#d9d9d9";
export const DEFAULT_TEXT_COLOR = "#000000";

/** Only plain #rrggbb values are accepted, so nothing else can be injected into the label CSS. */
export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

export const MAX_LABELS_PER_JOB = 2000;

export interface LabelRow {
  id: string;
  /** Product code / SKU. Only used to identify the row in the editor; it is not printed on the label. */
  code: string;
  /** Department (shown as "Dep:"). */
  dep: string;
  /** Retail price. null prints a dash. */
  retail: number | null;
  /** A1LB (our) price. */
  price: number | null;
  /** Number of identical labels to print. */
  copies: number;
}

export interface SheetConfig {
  pageWidth: number;
  pageHeight: number;
  labelWidth: number;
  labelHeight: number;
  columns: number;
  rows: number;
  marginLeft: number;
  marginTop: number;
  gapX: number;
  gapY: number;
}

export interface LabelStyle {
  /** Label background, #rrggbb. */
  background: string;
  /** Text colour, #rrggbb. */
  textColor: string;
  showOutline: boolean;
}

/** 4 columns x 10 rows of 2" x 1" labels, centred on Letter paper. */
export const DEFAULT_SHEET: SheetConfig = {
  pageWidth: 8.5,
  pageHeight: 11,
  labelWidth: 2,
  labelHeight: 1,
  columns: 4,
  rows: 10,
  marginLeft: 0.25,
  marginTop: 0.5,
  gapX: 0,
  gapY: 0,
};

export const DEFAULT_STYLE: LabelStyle = { background: DEFAULT_BACKGROUND, textColor: DEFAULT_TEXT_COLOR, showOutline: false };

export function labelsPerSheet(config: SheetConfig): number {
  return config.columns * config.rows;
}

/** Centre a grid on the page. Handy when the user changes columns/rows/gaps. */
export function centeredMargins(config: Pick<SheetConfig, "pageWidth" | "pageHeight" | "labelWidth" | "labelHeight" | "columns" | "rows" | "gapX" | "gapY">) {
  const gridWidth = config.columns * config.labelWidth + (config.columns - 1) * config.gapX;
  const gridHeight = config.rows * config.labelHeight + (config.rows - 1) * config.gapY;
  return {
    marginLeft: round((config.pageWidth - gridWidth) / 2),
    marginTop: round((config.pageHeight - gridHeight) / 2),
  };
}

export function validateSheet(config: SheetConfig): string[] {
  const problems: string[] = [];
  const isPositive = (value: number) => Number.isFinite(value) && value > 0;
  if (![config.columns, config.rows].every((value) => Number.isInteger(value) && value > 0)) problems.push("Columns and rows must be whole numbers above 0.");
  if (![config.labelWidth, config.labelHeight, config.pageWidth, config.pageHeight].every(isPositive)) problems.push("Sizes must be above 0.");
  if (![config.marginLeft, config.marginTop, config.gapX, config.gapY].every((value) => Number.isFinite(value) && value >= 0)) problems.push("Margins and gaps cannot be negative.");
  if (problems.length) return problems;

  const gridWidth = config.marginLeft + config.columns * config.labelWidth + (config.columns - 1) * config.gapX;
  const gridHeight = config.marginTop + config.rows * config.labelHeight + (config.rows - 1) * config.gapY;
  if (gridWidth > config.pageWidth + 0.001) problems.push(`The grid is ${round(gridWidth)}" wide but the page is ${config.pageWidth}" wide.`);
  if (gridHeight > config.pageHeight + 0.001) problems.push(`The grid is ${round(gridHeight)}" tall but the page is ${config.pageHeight}" tall.`);
  return problems;
}

/** Repeat each row `copies` times, capped at MAX_LABELS_PER_JOB. */
export function expandLabels(rows: LabelRow[]): LabelRow[] {
  const labels: LabelRow[] = [];
  for (const row of rows) {
    const copies = Math.max(0, Math.min(Math.floor(Number(row.copies) || 0), MAX_LABELS_PER_JOB));
    for (let copy = 0; copy < copies; copy++) {
      if (labels.length >= MAX_LABELS_PER_JOB) return labels;
      labels.push(row);
    }
  }
  return labels;
}

export function countLabels(rows: LabelRow[]): number {
  return rows.reduce((sum, row) => sum + Math.max(0, Math.floor(Number(row.copies) || 0)), 0);
}

/**
 * Split labels across sheets. `startPosition` (1-based) leaves the first N-1 slots of the
 * FIRST sheet empty so a partly used sheet of sticky labels can be reused.
 */
export function paginate(labels: LabelRow[], config: SheetConfig, startPosition = 1): Array<Array<LabelRow | null>> {
  const perSheet = labelsPerSheet(config);
  const offset = Math.min(Math.max(Math.floor(startPosition) || 1, 1), perSheet) - 1;
  const slots: Array<LabelRow | null> = [...Array<null>(offset).fill(null), ...labels];
  const pages: Array<Array<LabelRow | null>> = [];
  for (let index = 0; index < slots.length; index += perSheet) {
    const page = slots.slice(index, index + perSheet);
    while (page.length < perSheet) page.push(null);
    pages.push(page);
  }
  return pages;
}

export function formatMoney(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? "—" : `$${value.toFixed(2)}`;
}

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}

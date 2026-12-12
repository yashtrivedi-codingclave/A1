import {
  DEFAULT_SHEET,
  DEFAULT_STYLE,
  isHexColor,
  MAX_LABELS_PER_JOB,
  validateSheet,
  type LabelRow,
  type LabelStyle,
  type SheetConfig,
} from "./layout";

/** The print page reads the job the editor saved here (same browser, new tab). */
export const LABEL_JOB_STORAGE_KEY = "a1_label_job_v1";

export interface LabelJob {
  rows: LabelRow[];
  style: LabelStyle;
  config: SheetConfig;
  startPosition: number;
}

const SHEET_KEYS = Object.keys(DEFAULT_SHEET) as Array<keyof SheetConfig>;

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** Defensive parse of whatever is in storage. Returns null when nothing printable can be recovered. */
export function parseLabelJob(raw: string | null): LabelJob | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const input = data as Record<string, unknown>;
  if (!Array.isArray(input.rows)) return null;

  const rows: LabelRow[] = [];
  for (const [index, item] of input.rows.entries()) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const copies = Math.floor(Number(row.copies));
    if (!Number.isFinite(copies) || copies < 1) continue;
    rows.push({
      id: typeof row.id === "string" && row.id ? row.id : `row-${index}`,
      code: typeof row.code === "string" ? row.code : "",
      dep: typeof row.dep === "string" ? row.dep : "",
      retail: numberOrNull(row.retail),
      price: numberOrNull(row.price),
      copies: Math.min(copies, MAX_LABELS_PER_JOB),
    });
  }
  if (rows.length === 0) return null;

  const styleInput = (input.style && typeof input.style === "object" ? input.style : {}) as Record<string, unknown>;
  const style: LabelStyle = {
    background: isHexColor(styleInput.background) ? styleInput.background : DEFAULT_STYLE.background,
    textColor: isHexColor(styleInput.textColor) ? styleInput.textColor : DEFAULT_STYLE.textColor,
    showOutline: typeof styleInput.showOutline === "boolean" ? styleInput.showOutline : DEFAULT_STYLE.showOutline,
  };

  const configInput = (input.config && typeof input.config === "object" ? input.config : {}) as Record<string, unknown>;
  const candidate = { ...DEFAULT_SHEET };
  for (const key of SHEET_KEYS) {
    const value = Number(configInput[key]);
    if (configInput[key] !== undefined && Number.isFinite(value)) candidate[key] = value;
  }
  const config = validateSheet(candidate).length === 0 ? candidate : { ...DEFAULT_SHEET };

  const startPosition = Math.max(1, Math.floor(Number(input.startPosition)) || 1);
  return { rows, style, config, startPosition };
}

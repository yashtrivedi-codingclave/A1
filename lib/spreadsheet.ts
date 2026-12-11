import ExcelJS from "exceljs";
import Papa from "papaparse";

export const MAX_SPREADSHEET_BYTES = 50 * 1024 * 1024;
export const MAX_SPREADSHEET_ROWS = 5000;

export type SpreadsheetRow = Record<string, string>;

export type EmbeddedSheetImage = {
  buffer: Buffer;
  extension: string;
};

function cellToString(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("hyperlink" in value && typeof value.hyperlink === "string") {
      const text = "text" in value && typeof value.text === "string" ? value.text.trim() : "";
      if (/^https?:\/\//i.test(text)) return text;
      return value.hyperlink.trim() || text;
    }
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("result" in value && value.result != null) return cellToString(value.result as ExcelJS.CellValue);
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text ?? "").join("").trim();
    }
  }
  return String(value).trim();
}

export async function parseSpreadsheetBuffer(
  buffer: ArrayBuffer,
  filename: string,
): Promise<{
  rows: SpreadsheetRow[];
  embeddedImagesByRow: Map<number, EmbeddedSheetImage[]>;
  errors: string[];
}> {
  const lower = filename.toLowerCase();
  const embeddedImagesByRow = new Map<number, EmbeddedSheetImage[]>();

  if (lower.endsWith(".csv")) {
    const text = new TextDecoder("utf-8").decode(buffer);
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
    });
    const rows = parsed.data.map((raw) => {
      const normalized: SpreadsheetRow = {};
      for (const [key, val] of Object.entries(raw)) {
        const cleanKey = key.trim();
        if (cleanKey) normalized[cleanKey] = val == null ? "" : String(val).trim();
      }
      return normalized;
    });
    const errors = parsed.errors.map((err) => `Row ${(err.row ?? 0) + 2}: ${err.message}`);
    if (rows.length > MAX_SPREADSHEET_ROWS) {
      return {
        rows: [],
        embeddedImagesByRow,
        errors: [`Too many rows (${rows.length}). Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per upload.`],
      };
    }
    return { rows, embeddedImagesByRow, errors };
  }

  if (lower.endsWith(".xlsx")) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return {
        rows: [],
        embeddedImagesByRow,
        errors: ["The Excel workbook does not contain any sheets."],
      };
    }

    const headers: string[] = [];
    const headerRow = sheet.getRow(1);
    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      headers[colNumber] = cellToString(cell.value);
    });

    if (!headers.some(Boolean)) {
      return {
        rows: [],
        embeddedImagesByRow,
        errors: ["Row 1 must contain column headers."],
      };
    }

    const rows: SpreadsheetRow[] = [];
    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;
      const record: SpreadsheetRow = {};
      let hasAnyValue = false;
      for (let col = 1; col < headers.length; col++) {
        const header = headers[col];
        if (!header) continue;
        const val = cellToString(row.getCell(col).value);
        if (val) hasAnyValue = true;
        record[header] = val;
      }
      if (hasAnyValue) {
        record.__rowNumber = String(rowNumber);
        rows.push(record);
      }
    });

    if (rows.length > MAX_SPREADSHEET_ROWS) {
      return {
        rows: [],
        embeddedImagesByRow,
        errors: [`Too many rows (${rows.length}). Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per upload.`],
      };
    }

    // Extract any images pasted directly inside worksheet rows
    for (const img of sheet.getImages()) {
      const media = workbook.getImage(Number(img.imageId));
      if (!media?.buffer) continue;
      const tl = img.range?.tl as { nativeRow?: number; row?: number } | undefined;
      const zeroBasedRow = typeof tl?.nativeRow === "number" ? tl.nativeRow : tl?.row;
      if (typeof zeroBasedRow !== "number") continue;
      const rowNumber = Math.floor(zeroBasedRow) + 1;
      if (rowNumber < 2) continue;

      const list = embeddedImagesByRow.get(rowNumber) ?? [];
      list.push({
        buffer: Buffer.isBuffer(media.buffer)
          ? media.buffer
          : Buffer.from(new Uint8Array(media.buffer as ArrayBuffer)),
        extension: media.extension || "png",
      });
      embeddedImagesByRow.set(rowNumber, list);
    }

    return { rows, embeddedImagesByRow, errors: [] };
  }

  return {
    rows: [],
    embeddedImagesByRow,
    errors: ["Unsupported file format. Upload a .xlsx Excel or .csv file."],
  };
}

export async function buildSampleWorkbookBuffer(
  sheetName: string,
  headers: string[],
  sampleRows: Array<Array<string | number | boolean>>,
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  const headerRow = sheet.addRow(headers);
  headerRow.font = { bold: true };

  for (const row of sampleRows) {
    sheet.addRow(row);
  }

  headers.forEach((header, idx) => {
    const maxLen = Math.max(
      header.length,
      ...sampleRows.map((row) => String(row[idx] ?? "").length),
    );
    sheet.getColumn(idx + 1).width = Math.min(Math.max(maxLen + 4, 12), 48);
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(arrayBuffer);
}

export function buildSampleCsvText(
  headers: string[],
  sampleRows: Array<Array<string | number | boolean>>,
): string {
  return Papa.unparse({
    fields: headers,
    data: sampleRows.map((row) => row.map((cell) => String(cell ?? ""))),
  });
}

export function rowsToCsvText(rows: SpreadsheetRow[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]).filter((h) => h !== "__rowNumber");
  return Papa.unparse({
    fields: headers,
    data: rows.map((row) => headers.map((header) => row[header] ?? "")),
  });
}

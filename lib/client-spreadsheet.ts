"use client";

import Papa from "papaparse";
import type { CellValue } from "exceljs";
import { MAX_SPREADSHEET_ROWS, type SpreadsheetRow } from "./spreadsheet";

export type EmbeddedClientImage = {
  blob: Blob;
  extension: string;
};

export type CloudinarySignPayload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};

function cellToString(value: CellValue): string {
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
    if ("result" in value && value.result != null) return cellToString(value.result as CellValue);
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text ?? "").join("").trim();
    }
  }
  return String(value).trim();
}

function toBlobFromExcelMedia(raw: unknown, extension: string): Blob | null {
  if (!raw) return null;
  const mime = extension === "jpg" || extension === "jpeg"
    ? "image/jpeg"
    : `image/${extension || "png"}`;

  if (raw instanceof ArrayBuffer) {
    return new Blob([new Uint8Array(raw)], { type: mime });
  }
  if (ArrayBuffer.isView(raw)) {
    const copy = new Uint8Array(raw.byteLength);
    copy.set(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
    return new Blob([copy], { type: mime });
  }
  return null;
}

export async function parseSpreadsheetClient(file: File): Promise<{
  rows: SpreadsheetRow[];
  embeddedImagesByRow: Map<number, EmbeddedClientImage[]>;
  errors: string[];
}> {
  const lower = file.name.toLowerCase();
  const embeddedImagesByRow = new Map<number, EmbeddedClientImage[]>();

  if (lower.endsWith(".csv")) {
    const text = await file.text();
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
    if (rows.length > MAX_SPREADSHEET_ROWS) {
      return {
        rows: [],
        embeddedImagesByRow,
        errors: [`Too many rows (${rows.length.toLocaleString()}). Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per upload.`],
      };
    }
    const errors = parsed.errors.map((err) => `Row ${(err.row ?? 0) + 2}: ${err.message}`);
    return { rows, embeddedImagesByRow, errors };
  }

  if (lower.endsWith(".xlsx")) {
    const arrayBuffer = await file.arrayBuffer();
    const ExcelJSModule = await import("exceljs");
    const ExcelJS = ExcelJSModule.default ?? ExcelJSModule;
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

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
        errors: [`Too many rows (${rows.length.toLocaleString()}). Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per upload.`],
      };
    }

    for (const img of sheet.getImages()) {
      const media = workbook.getImage(Number(img.imageId));
      const tl = img.range?.tl as { nativeRow?: number; row?: number } | undefined;
      const zeroBasedRow = typeof tl?.nativeRow === "number" ? tl.nativeRow : tl?.row;
      if (typeof zeroBasedRow !== "number") continue;
      const rowNumber = Math.floor(zeroBasedRow) + 1;
      if (rowNumber < 2) continue;

      const extension = media?.extension || "png";
      const blob = toBlobFromExcelMedia(media?.buffer, extension);
      if (!blob) continue;

      const list = embeddedImagesByRow.get(rowNumber) ?? [];
      list.push({ blob, extension });
      embeddedImagesByRow.set(rowNumber, list);
    }

    return { rows, embeddedImagesByRow, errors: [] };
  }

  return {
    rows: [],
    embeddedImagesByRow,
    errors: ["Unsupported file format. Upload an Excel (.xlsx) or CSV (.csv) file."],
  };
}

export async function getCloudinarySignature(): Promise<CloudinarySignPayload> {
  const res = await fetch("/api/admin/cloudinary-sign", { method: "POST" });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.signature) {
    throw new Error(data?.error ?? "Could not obtain Cloudinary upload signature.");
  }
  return data as CloudinarySignPayload;
}

export async function uploadBlobDirectToCloudinary(
  blob: Blob,
  filename: string,
  sign: CloudinarySignPayload,
): Promise<string> {
  const form = new FormData();
  form.append("file", blob, filename);
  form.append("api_key", sign.apiKey);
  form.append("timestamp", String(sign.timestamp));
  form.append("signature", sign.signature);
  form.append("folder", sign.folder);
  form.append("allowed_formats", sign.allowedFormats);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.secure_url) {
    throw new Error(json?.error?.message ?? `Cloudinary upload failed for ${filename}`);
  }
  return json.secure_url as string;
}


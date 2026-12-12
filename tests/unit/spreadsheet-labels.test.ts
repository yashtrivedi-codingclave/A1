import { describe, expect, it } from "vitest";
import { buildSampleCsvText, buildSampleWorkbookBuffer, parseSpreadsheetBuffer } from "@/lib/spreadsheet";
import { LABEL_TEMPLATE_HEADERS, LABEL_TEMPLATE_SAMPLE, rowsFromSpreadsheet } from "@/lib/labels/parse";

const toArrayBuffer = (bytes: Uint8Array) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

describe("label template -> parse -> label rows (real Excel/CSV files)", () => {
  it("round-trips the .xlsx template", async () => {
    const bytes = await buildSampleWorkbookBuffer("Labels", [...LABEL_TEMPLATE_HEADERS], LABEL_TEMPLATE_SAMPLE);
    const parsed = await parseSpreadsheetBuffer(toArrayBuffer(bytes), "label-template.xlsx");
    expect(parsed.errors).toEqual([]);
    const labels = rowsFromSpreadsheet(parsed.rows);
    expect(labels.errors).toEqual([]);
    expect(labels.rows).toHaveLength(LABEL_TEMPLATE_SAMPLE.length);
    expect(labels.rows[0]).toMatchObject({ code: "1001", retail: 19.99, price: 14.99 });
  });

  it("round-trips the .csv template", async () => {
    const csv = buildSampleCsvText([...LABEL_TEMPLATE_HEADERS], LABEL_TEMPLATE_SAMPLE);
    const parsed = await parseSpreadsheetBuffer(new TextEncoder().encode(csv).buffer as ArrayBuffer, "labels.csv");
    const labels = rowsFromSpreadsheet(parsed.rows);
    expect(labels.rows.map((row) => row.code)).toEqual(["1001", "1002", "1003"]);
    expect(labels.rows[2]).toMatchObject({ dep: "Tools", retail: 16.99, price: 11.99 });
  });
});

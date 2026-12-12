import { describe, expect, it } from "vitest";
import {
  DEFAULT_SHEET,
  MAX_LABELS_PER_JOB,
  centeredMargins,
  countLabels,
  expandLabels,
  formatMoney,
  labelsPerSheet,
  paginate,
  validateSheet,
  type LabelRow,
} from "@/lib/labels/layout";

const row = (id: string, copies = 1): LabelRow => ({ id, code: id, dep: "Tools", retail: 20, price: 10, copies });

describe("label sheet maths (2in x 1in on 8.5in x 11in)", () => {
  it("fits 4 x 10 = 40 labels per sheet", () => {
    expect(DEFAULT_SHEET).toMatchObject({ pageWidth: 8.5, pageHeight: 11, labelWidth: 2, labelHeight: 1 });
    expect(labelsPerSheet(DEFAULT_SHEET)).toBe(40);
  });

  it("default margins centre the grid on the page", () => {
    expect(centeredMargins(DEFAULT_SHEET)).toEqual({ marginLeft: 0.25, marginTop: 0.5 });
    expect(DEFAULT_SHEET.marginLeft).toBe(0.25);
    expect(DEFAULT_SHEET.marginTop).toBe(0.5);
  });

  it("accepts the default layout and rejects impossible ones", () => {
    expect(validateSheet(DEFAULT_SHEET)).toEqual([]);
    expect(validateSheet({ ...DEFAULT_SHEET, columns: 5 })[0]).toMatch(/wide/);
    expect(validateSheet({ ...DEFAULT_SHEET, rows: 11 })[0]).toMatch(/tall/);
    expect(validateSheet({ ...DEFAULT_SHEET, columns: 0 })).not.toEqual([]);
    expect(validateSheet({ ...DEFAULT_SHEET, marginTop: -1 })).not.toEqual([]);
    expect(validateSheet({ ...DEFAULT_SHEET, labelWidth: Number.NaN })).not.toEqual([]);
  });
});

describe("expandLabels / countLabels", () => {
  it("repeats rows by their copies", () => {
    expect(expandLabels([row("a", 2), row("b", 3)]).map((label) => label.id)).toEqual(["a", "a", "b", "b", "b"]);
    expect(countLabels([row("a", 2), row("b", 3)])).toBe(5);
  });

  it("ignores zero / invalid copies", () => {
    expect(expandLabels([row("a", 0), row("b", Number.NaN)])).toEqual([]);
  });

  it("never expands past the per-job cap", () => {
    expect(expandLabels([row("a", 1500), row("b", 1500)])).toHaveLength(MAX_LABELS_PER_JOB);
  });
});

describe("paginate", () => {
  it("pads the last sheet with empty slots", () => {
    const pages = paginate(expandLabels([row("a", 45)]), DEFAULT_SHEET);
    expect(pages).toHaveLength(2);
    expect(pages[0].every(Boolean)).toBe(true);
    expect(pages[1].filter(Boolean)).toHaveLength(5);
    expect(pages[1]).toHaveLength(40);
  });

  it("returns no pages for no labels", () => {
    expect(paginate([], DEFAULT_SHEET)).toEqual([]);
  });

  it("start position leaves earlier slots blank on the first sheet only", () => {
    const pages = paginate(expandLabels([row("a", 3)]), DEFAULT_SHEET, 5);
    expect(pages).toHaveLength(1);
    expect(pages[0].slice(0, 4)).toEqual([null, null, null, null]);
    expect(pages[0].slice(4, 7).every(Boolean)).toBe(true);
  });

  it("start position can push labels onto an extra sheet", () => {
    const pages = paginate(expandLabels([row("a", 40)]), DEFAULT_SHEET, 2);
    expect(pages).toHaveLength(2);
    expect(pages[1].filter(Boolean)).toHaveLength(1);
  });

  it("clamps a silly start position", () => {
    expect(paginate(expandLabels([row("a", 1)]), DEFAULT_SHEET, 999)[0][39]).not.toBeNull();
    expect(paginate(expandLabels([row("a", 1)]), DEFAULT_SHEET, -4)[0][0]).not.toBeNull();
  });
});

describe("formatMoney", () => {
  it("formats dollars and shows a dash when unknown", () => {
    expect(formatMoney(14.9)).toBe("$14.90");
    expect(formatMoney(0)).toBe("$0.00");
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(Number.NaN)).toBe("—");
  });
});

import { describe, expect, it } from "vitest";
import { LABEL_TEMPLATE_HEADERS, LABEL_TEMPLATE_SAMPLE, normalizeHeader, parseMoney, rowsFromSpreadsheet } from "@/lib/labels/parse";

describe("parseMoney", () => {
  it.each([
    ["$1,299.99", 1299.99],
    [" 14.5 ", 14.5],
    ["7", 7],
    [3.456, 3.46],
  ])("reads %j as %d", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", null, undefined])("rejects %j", (input) => {
    expect(parseMoney(input as string | null | undefined)).toBeNull();
  });
});

describe("normalizeHeader", () => {
  it("ignores case, spaces and punctuation but keeps #", () => {
    expect(normalizeHeader("A1LB Price")).toBe("a1lbprice");
    expect(normalizeHeader(" Item # ")).toBe("item#");
    expect(normalizeHeader("Retail_Price ($)")).toBe("retailprice");
  });
});

describe("rowsFromSpreadsheet", () => {
  it("reads the downloadable template", () => {
    const sheet = LABEL_TEMPLATE_SAMPLE.map((cells) =>
      Object.fromEntries(LABEL_TEMPLATE_HEADERS.map((header, index) => [header, String(cells[index])])),
    );
    const result = rowsFromSpreadsheet(sheet);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.rows).toHaveLength(LABEL_TEMPLATE_SAMPLE.length);
    expect(result.rows[0]).toMatchObject({ code: "1001", dep: "Home & Kitchen", retail: 19.99, price: 14.99, copies: 1 });
    expect(result.rows[1]).toMatchObject({ copies: 2 });
  });

  it("understands alternative header names", () => {
    const result = rowsFromSpreadsheet([{ SKU: "X9", Dept: "Toys", MSRP: "$30", "Our Price": "$12.50", Qty: "4" }]);
    expect(result.errors).toEqual([]);
    expect(result.rows[0]).toMatchObject({ code: "X9", dep: "Toys", retail: 30, price: 12.5, copies: 4 });
  });

  it("fails clearly when there is no price column", () => {
    const result = rowsFromSpreadsheet([{ Code: "1", Department: "Toys" }]);
    expect(result.rows).toEqual([]);
    expect(result.errors[0]).toMatch(/price column/i);
  });

  it("warns (but still works) when department / retail are missing", () => {
    const result = rowsFromSpreadsheet([{ Code: "1", Price: "5" }]);
    expect(result.rows).toHaveLength(1);
    expect(result.warnings.join(" ")).toMatch(/Department/);
    expect(result.warnings.join(" ")).toMatch(/Retail/);
    expect(result.rows[0].retail).toBeNull();
  });

  it("skips rows with a bad price and reports the row number", () => {
    const result = rowsFromSpreadsheet([
      { __rowNumber: "2", Code: "1", "A1LB Price": "5" },
      { __rowNumber: "3", Code: "2", "A1LB Price": "oops" },
    ]);
    expect(result.rows).toHaveLength(1);
    expect(result.errors[0]).toMatch(/Row 3/);
  });

  it("falls back to 1 copy for invalid copies", () => {
    const result = rowsFromSpreadsheet([{ Code: "1", "A1LB Price": "5", Copies: "0" }]);
    expect(result.rows[0].copies).toBe(1);
    expect(result.warnings.join(" ")).toMatch(/copies/i);
  });

  it("uses the product name when there is no code", () => {
    const result = rowsFromSpreadsheet([{ Name: "Cordless Drill", "A1LB Price": "40" }]);
    expect(result.rows[0].code).toBe("Cordless Drill");
  });

  it("reports an empty sheet", () => {
    expect(rowsFromSpreadsheet([]).errors).not.toEqual([]);
  });
});

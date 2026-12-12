import { describe, expect, it } from "vitest";
import { parseLabelJob } from "@/lib/labels/job";
import { DEFAULT_SHEET, DEFAULT_STYLE, MAX_LABELS_PER_JOB, isHexColor } from "@/lib/labels/layout";

const valid = {
  rows: [{ id: "a", code: "1001", dep: "Tools", retail: 20, price: 10, copies: 3 }],
  style: { background: "#ffe600", textColor: "#112233", showOutline: true },
  config: DEFAULT_SHEET,
  startPosition: 7,
};

describe("parseLabelJob", () => {
  it("round-trips a saved job", () => {
    expect(parseLabelJob(JSON.stringify(valid))).toEqual({
      rows: valid.rows,
      style: valid.style,
      config: DEFAULT_SHEET,
      startPosition: 7,
    });
  });

  it.each([null, "", "not json", "null", "42", "{}", '{"rows":"x"}', '{"rows":[]}'])("returns null for %j", (raw) => {
    expect(parseLabelJob(raw)).toBeNull();
  });

  it("drops rows without copies and repairs bad fields", () => {
    const job = parseLabelJob(
      JSON.stringify({
        rows: [
          { id: "ok", code: 5, dep: null, retail: "abc", price: "12.5", copies: 2 },
          { id: "zero", code: "x", copies: 0 },
          "junk",
        ],
      }),
    );
    expect(job?.rows).toHaveLength(1);
    expect(job?.rows[0]).toEqual({ id: "ok", code: "", dep: "", retail: null, price: 12.5, copies: 2 });
    expect(job?.style).toEqual(DEFAULT_STYLE);
    expect(job?.config).toEqual(DEFAULT_SHEET);
    expect(job?.startPosition).toBe(1);
  });

  it("only accepts #rrggbb colours (nothing else can reach the label CSS)", () => {
    const bad = ["red", "#fff", "#12345g", "url(javascript:alert(1))", "#ffffff; background: red", 5, null];
    for (const value of bad) {
      const job = parseLabelJob(JSON.stringify({ ...valid, style: { background: value, textColor: value } }));
      expect(job?.style.background).toBe(DEFAULT_STYLE.background);
      expect(job?.style.textColor).toBe(DEFAULT_STYLE.textColor);
    }
    expect(isHexColor("#AbCdEf")).toBe(true);
    expect(isHexColor("#abc")).toBe(false);
  });

  it("caps copies and falls back to the default layout when the saved one does not fit", () => {
    const job = parseLabelJob(JSON.stringify({ ...valid, rows: [{ ...valid.rows[0], copies: 99999 }], config: { ...DEFAULT_SHEET, columns: 9 } }));
    expect(job?.rows[0].copies).toBe(MAX_LABELS_PER_JOB);
    expect(job?.config).toEqual(DEFAULT_SHEET);
  });
});

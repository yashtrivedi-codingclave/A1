// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { LabelCard, LabelSheets } from "@/components/labels/label-sheet";
import { DEFAULT_SHEET, DEFAULT_STYLE, type LabelRow } from "@/lib/labels/layout";

afterEach(cleanup);

const row: LabelRow = { id: "a", code: "1007", dep: "Home & Kitchen", retail: 39.99, price: 14.5, copies: 1 };

describe("<LabelCard>", () => {
  it("prints only the store name, Dep, Retail Price and A1LB Price", () => {
    render(<LabelCard row={row} style={DEFAULT_STYLE} config={DEFAULT_SHEET} />);
    const label = screen.getByTestId("label");
    expect(label.textContent).toBe("A1 Liquidation & Bargain OutletDep: Home & KitchenRetail Price: $39.99A1LB Price:$14.50");
  });

  it("has no barcode and does not print the product code", () => {
    render(<LabelCard row={row} style={DEFAULT_STYLE} config={DEFAULT_SHEET} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByTestId("label").querySelector("svg")).toBeNull();
    expect(screen.getByTestId("label").textContent).not.toContain("1007");
  });

  it("is exactly 2in x 1in", () => {
    render(<LabelCard row={row} style={DEFAULT_STYLE} config={DEFAULT_SHEET} />);
    const label = screen.getByTestId("label");
    expect(label.style.width).toBe("2in");
    expect(label.style.height).toBe("1in");
  });

  it("is gray with black text by default", () => {
    render(<LabelCard row={row} style={DEFAULT_STYLE} config={DEFAULT_SHEET} />);
    const label = screen.getByTestId("label");
    expect(label.style.background).toBe("rgb(217, 217, 217)");
    expect(label.style.color).toBe("rgb(0, 0, 0)");
  });

  it("uses the background and text colours chosen in the admin", () => {
    render(<LabelCard row={row} style={{ ...DEFAULT_STYLE, background: "#ffe600", textColor: "#b91c1c" }} config={DEFAULT_SHEET} />);
    const label = screen.getByTestId("label");
    expect(label.style.background).toBe("rgb(255, 230, 0)");
    expect(label.style.color).toBe("rgb(185, 28, 28)");
  });

  it("falls back to gray + black for an invalid colour", () => {
    render(<LabelCard row={row} style={{ ...DEFAULT_STYLE, background: "red; x", textColor: "nope" }} config={DEFAULT_SHEET} />);
    const label = screen.getByTestId("label");
    expect(label.style.background).toBe("rgb(217, 217, 217)");
    expect(label.style.color).toBe("rgb(0, 0, 0)");
  });

  it("shows a dash for an unknown retail price", () => {
    render(<LabelCard row={{ ...row, retail: null }} style={DEFAULT_STYLE} config={DEFAULT_SHEET} />);
    expect(screen.getByTestId("label").textContent).toContain("Retail Price: —");
  });
});

describe("<LabelSheets>", () => {
  it("lays 41 labels onto two Letter sheets (40 + 1)", () => {
    const { container } = render(<LabelSheets rows={[{ ...row, copies: 41 }]} config={DEFAULT_SHEET} style={DEFAULT_STYLE} />);
    const sheets = screen.getAllByTestId("label-sheet");
    expect(sheets).toHaveLength(2);
    expect(within(sheets[0]).getAllByTestId("label")).toHaveLength(40);
    expect(within(sheets[1]).getAllByTestId("label")).toHaveLength(1);
    expect(container.querySelectorAll("[data-testid='label']")).toHaveLength(41);
  });

  it("positions the grid on 8.5in x 11in paper with a 4-column grid", () => {
    render(<LabelSheets rows={[row]} config={DEFAULT_SHEET} style={DEFAULT_STYLE} />);
    const sheet = screen.getByTestId("label-sheet");
    expect(sheet.style.width).toBe("8.5in");
    expect(sheet.style.paddingLeft).toBe("0.25in");
    expect(sheet.style.paddingTop).toBe("0.5in");
    expect(sheet.style.gridTemplateColumns).toBe("repeat(4, 2in)");
  });

  it("leaves leading slots empty when starting part-way down a sheet", () => {
    render(<LabelSheets rows={[row]} config={DEFAULT_SHEET} style={DEFAULT_STYLE} startPosition={3} />);
    const sheet = screen.getByTestId("label-sheet");
    expect(sheet.children[0].getAttribute("data-testid")).toBeNull();
    expect(sheet.children[1].getAttribute("data-testid")).toBeNull();
    expect(sheet.children[2].getAttribute("data-testid")).toBe("label");
  });

  it("renders nothing when there are no labels", () => {
    render(<LabelSheets rows={[]} config={DEFAULT_SHEET} style={DEFAULT_STYLE} />);
    expect(screen.queryByTestId("label-sheet")).toBeNull();
  });
});

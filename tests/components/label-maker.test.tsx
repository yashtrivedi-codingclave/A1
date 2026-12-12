// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { LabelMaker } from "@/components/labels/label-maker";
import { LABEL_JOB_STORAGE_KEY } from "@/lib/labels/job";
import { createMemoryStorage } from "../helpers/memory-storage";

const product = {
  id: "p1",
  title: "Cordless Drill",
  qty: 3,
  label: { id: "product-p1", code: "A1-77", dep: "Tools", retail: 49.99, price: 24.5, copies: 1 },
};

function mockFetch(handler: (url: string, init?: RequestInit) => unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const result = handler(String(url), init) as { ok?: boolean; body: unknown };
      return { ok: result.ok ?? true, json: async () => result.body };
    }),
  );
}

beforeEach(() => {
  vi.stubGlobal("localStorage", createMemoryStorage());
  mockFetch((url) => (url.includes("/products") ? { body: { products: [product] } } : { body: {} }));
});
afterEach(cleanup);

describe("<LabelMaker>", () => {
  it("starts empty and disables printing", () => {
    render(<LabelMaker />);
    expect(screen.getByText(/Nothing yet/)).toBeTruthy();
    expect((screen.getByRole("button", { name: /Print/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("adds a product from the catalogue with one label per unit in stock", async () => {
    const user = userEvent.setup();
    render(<LabelMaker />);
    await user.click(await screen.findByRole("button", { name: /Add 3/ }));
    const table = screen.getByRole("table");
    expect((within(table).getByLabelText("Product code") as HTMLInputElement).value).toBe("A1-77");
    expect((within(table).getByLabelText("Copies") as HTMLInputElement).value).toBe("3");
    expect(screen.getByRole("button", { name: "Print 3 labels" })).toBeTruthy();
  });

  it("adds the same product twice by increasing copies, not duplicating rows", async () => {
    const user = userEvent.setup();
    render(<LabelMaker />);
    const add = await screen.findByRole("button", { name: /Add 3/ });
    await user.click(add);
    await user.click(add);
    expect(within(screen.getByRole("table")).getAllByLabelText("Copies")).toHaveLength(1);
    expect((within(screen.getByRole("table")).getByLabelText("Copies") as HTMLInputElement).value).toBe("6");
  });

  it("types in a manual label and previews the sheet", async () => {
    const user = userEvent.setup();
    render(<LabelMaker />);
    await user.click(screen.getByRole("tab", { name: "Type one in" }));
    await user.type(screen.getByLabelText(/^Product code/), "9001");
    await user.type(screen.getByLabelText("Dep"), "Toys");
    await user.type(screen.getByLabelText("Retail Price ($)"), "30");
    await user.type(screen.getByLabelText("A1LB Price ($)"), "12.5");
    await user.clear(screen.getByLabelText("Copies"));
    await user.type(screen.getByLabelText("Copies"), "5");
    await user.click(screen.getByRole("button", { name: "Add label" }));

    expect(screen.getByText(/1 items · 5 labels/)).toBeTruthy();
    expect(screen.getAllByTestId("label")).toHaveLength(5);
    expect(screen.getAllByTestId("label")[0].textContent).toContain("A1LB Price:$12.50");
  });

  it("uploads an Excel sheet and lists the rows it found", async () => {
    mockFetch((url) =>
      url.includes("/labels/parse")
        ? {
            body: {
              rows: [
                { id: "r1", code: "1001", dep: "Home", retail: 19.99, price: 14.99, copies: 1 },
                { id: "r2", code: "1002", dep: "Tools", retail: 39.99, price: 24.99, copies: 2 },
              ],
              errors: [],
              warnings: ["Row 4: copies \"x\" is invalid, using 1."],
            },
          }
        : { body: { products: [] } },
    );
    const user = userEvent.setup();
    const { container } = render(<LabelMaker />);
    await user.click(screen.getByRole("tab", { name: "Upload Excel / CSV" }));
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    await user.upload(input, new File(["x"], "stock.xlsx"));

    await waitFor(() => expect(screen.getByText(/2 items · 3 labels/)).toBeTruthy());
    expect(screen.getByText(/Row 4: copies/)).toBeTruthy();
  });

  it("shows the server's error when the upload is rejected", async () => {
    mockFetch((url) => (url.includes("/labels/parse") ? { ok: false, body: { error: "Could not find a price column." } } : { body: { products: [] } }));
    const user = userEvent.setup();
    const { container } = render(<LabelMaker />);
    await user.click(screen.getByRole("tab", { name: "Upload Excel / CSV" }));
    await user.upload(container.querySelector("input[type=file]") as HTMLInputElement, new File(["x"], "bad.csv"));
    await waitFor(() => expect(screen.getByText("Could not find a price column.")).toBeTruthy());
    expect(screen.getByText(/Nothing yet/)).toBeTruthy();
  });

  it("changes the preview colours and can reset them to gray + black", async () => {
    const user = userEvent.setup();
    render(<LabelMaker />);
    await user.click(await screen.findByRole("button", { name: /Add 3/ }));
    fireEvent.change(screen.getByLabelText("Label background"), { target: { value: "#ffe600" } });
    fireEvent.change(screen.getByLabelText("Text colour"), { target: { value: "#0000ff" } });
    const label = screen.getAllByTestId("label")[0];
    expect(label.style.background).toBe("rgb(255, 230, 0)");
    expect(label.style.color).toBe("rgb(0, 0, 255)");

    await user.click(screen.getByRole("button", { name: "Reset to gray + black" }));
    expect(screen.getAllByTestId("label")[0].style.background).toBe("rgb(217, 217, 217)");
    expect(screen.getAllByTestId("label")[0].style.color).toBe("rgb(0, 0, 0)");
  });

  it("removes a row and clears all", async () => {
    const user = userEvent.setup();
    render(<LabelMaker />);
    await user.click(await screen.findByRole("button", { name: /Add 3/ }));
    await user.click(screen.getByRole("button", { name: "Remove A1-77" }));
    expect(screen.getByText(/Nothing yet/)).toBeTruthy();
  });

  it("saves the job for the print page and opens it", async () => {
    const open = vi.fn();
    vi.stubGlobal("open", open);
    const user = userEvent.setup();
    render(<LabelMaker />);
    await user.click(await screen.findByRole("button", { name: /Add 3/ }));
    fireEvent.change(screen.getByLabelText("Label background"), { target: { value: "#ffe600" } });
    await user.click(screen.getByRole("button", { name: "Text colour: Red" }));
    await user.click(screen.getByRole("button", { name: "Print 3 labels" }));

    expect(open).toHaveBeenCalledWith("/admin/label-print", "_blank");
    const saved = JSON.parse(window.localStorage.getItem(LABEL_JOB_STORAGE_KEY) ?? "null");
    expect(saved.rows[0]).toMatchObject({ code: "A1-77", copies: 3, price: 24.5 });
    expect(saved.style).toEqual({ background: "#ffe600", textColor: "#b91c1c", showOutline: false });
    expect(saved.config).toMatchObject({ labelWidth: 2, labelHeight: 1, pageWidth: 8.5, pageHeight: 11, columns: 4, rows: 10 });
  });

  it("blocks printing when the layout does not fit the page", async () => {
    const user = userEvent.setup();
    render(<LabelMaker />);
    await user.click(await screen.findByRole("button", { name: /Add 3/ }));
    await user.click(screen.getByText("Advanced sheet layout"));
    fireEvent.change(screen.getByLabelText("Columns"), { target: { value: "6" } });
    expect(screen.getByRole("alert").textContent).toMatch(/wide/);
    expect((screen.getByRole("button", { name: /Print/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.hoisted(() => vi.fn());
const prismaMock = vi.hoisted(() => ({ product: { findMany: vi.fn() } }));

vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { POST as parseUpload } from "@/app/api/admin/labels/parse/route";
import { GET as template } from "@/app/api/admin/labels/template/route";
import { GET as products } from "@/app/api/admin/labels/products/route";
import { buildSampleWorkbookBuffer, parseSpreadsheetBuffer } from "@/lib/spreadsheet";
import { LABEL_TEMPLATE_HEADERS, LABEL_TEMPLATE_SAMPLE } from "@/lib/labels/parse";

const signedIn = { user: { email: "admin@a1.test" } };

function upload(content: BlobPart, name: string) {
  const form = new FormData();
  form.set("file", new File([content], name));
  return new Request("http://localhost/api/admin/labels/parse", { method: "POST", body: form });
}

beforeEach(() => {
  authMock.mockResolvedValue(signedIn);
});

describe("POST /api/admin/labels/parse", () => {
  it("requires an admin session", async () => {
    authMock.mockResolvedValue(null);
    expect((await parseUpload(upload("a", "a.csv"))).status).toBe(401);
  });

  it("rejects requests without a file", async () => {
    const response = await parseUpload(new Request("http://localhost/x", { method: "POST", body: new FormData() }));
    expect(response.status).toBe(400);
  });

  it("rejects an empty file", async () => {
    expect((await parseUpload(upload("", "empty.csv"))).status).toBe(400);
  });

  it("turns a CSV into label rows", async () => {
    const csv = "Product Code,Department,Retail Price,A1LB Price,Copies\n5001,Toys,$29.99,$12.50,3\n5002,Tools,40,18,1\n";
    const response = await parseUpload(upload(csv, "items.csv"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.rows).toHaveLength(2);
    expect(body.rows[0]).toMatchObject({ code: "5001", dep: "Toys", retail: 29.99, price: 12.5, copies: 3 });
    expect(body.matched.price).toBe("A1LB Price");
  });

  it("turns a real .xlsx into label rows", async () => {
    const bytes = await buildSampleWorkbookBuffer("Labels", [...LABEL_TEMPLATE_HEADERS], LABEL_TEMPLATE_SAMPLE);
    const response = await parseUpload(upload(bytes as BlobPart, "template.xlsx"));
    expect(response.status).toBe(200);
    expect((await response.json()).rows).toHaveLength(LABEL_TEMPLATE_SAMPLE.length);
  });

  it("reports skipped rows but still returns the good ones", async () => {
    const response = await parseUpload(upload("Code,A1LB Price\n1,5\n2,abc\n", "mixed.csv"));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.rows).toHaveLength(1);
    expect(body.errors[0]).toMatch(/Row 3/);
  });

  it("explains when the price column is missing", async () => {
    const response = await parseUpload(upload("Code,Department\n1,Toys\n", "bad.csv"));
    expect(response.status).toBe(422);
    expect((await response.json()).error).toMatch(/price column/i);
  });
});

describe("GET /api/admin/labels/template", () => {
  it("requires an admin session", async () => {
    authMock.mockResolvedValue(null);
    expect((await template(new Request("http://localhost/api/admin/labels/template"))).status).toBe(401);
  });

  it("serves an .xlsx that the parser can read back", async () => {
    const response = await template(new Request("http://localhost/api/admin/labels/template"));
    expect(response.headers.get("content-type")).toContain("spreadsheetml.sheet");
    expect(response.headers.get("content-disposition")).toContain("label-template.xlsx");
    const parsed = await parseSpreadsheetBuffer(await response.arrayBuffer(), "label-template.xlsx");
    expect(parsed.rows).toHaveLength(LABEL_TEMPLATE_SAMPLE.length);
    expect(Object.keys(parsed.rows[0])).toEqual(expect.arrayContaining([...LABEL_TEMPLATE_HEADERS]));
  });

  it("serves a CSV on request", async () => {
    const response = await template(new Request("http://localhost/api/admin/labels/template?format=csv"));
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(await response.text()).toContain("Product Code,Department,Retail Price,A1LB Price");
  });
});

describe("GET /api/admin/labels/products", () => {
  const product = {
    id: "p1",
    productCode: "A1-77",
    upc: "012345678905",
    title: "Cordless Drill",
    retailPrice: "49.99",
    a1Price: "24.5",
    qty: 4,
    category: { name: "Tools" },
  };

  it("requires an admin session", async () => {
    authMock.mockResolvedValue(null);
    expect((await products(new Request("http://localhost/api/admin/labels/products"))).status).toBe(401);
    expect(prismaMock.product.findMany).not.toHaveBeenCalled();
  });

  it("maps products to printable label rows", async () => {
    prismaMock.product.findMany.mockResolvedValue([product, { ...product, id: "p2", productCode: null, category: null }]);
    const response = await products(new Request("http://localhost/api/admin/labels/products"));
    const body = await response.json();
    expect(body.products[0]).toEqual({
      id: "p1",
      title: "Cordless Drill",
      qty: 4,
      label: { id: "product-p1", code: "A1-77", dep: "Tools", retail: 49.99, price: 24.5, copies: 1 },
    });
    // falls back to the UPC when there is no product code, and blank Dep without a category
    expect(body.products[1].label).toMatchObject({ code: "012345678905", dep: "" });
  });

  it("searches name, code, UPC and brand, skips deleted products, and caps the limit", async () => {
    prismaMock.product.findMany.mockResolvedValue([]);
    await products(new Request("http://localhost/api/admin/labels/products?q=drill&limit=9999"));
    const args = prismaMock.product.findMany.mock.calls[0][0];
    expect(args.take).toBe(200);
    expect(args.where.deletedAt).toBeNull();
    expect(args.where.OR.map((clause: object) => Object.keys(clause)[0])).toEqual(["title", "productCode", "upc", "brand"]);
  });

  it("returns an empty list instead of failing when the database errors", async () => {
    prismaMock.product.findMany.mockRejectedValue(new Error("db"));
    const response = await products(new Request("http://localhost/api/admin/labels/products"));
    expect((await response.json()).products).toEqual([]);
  });
});

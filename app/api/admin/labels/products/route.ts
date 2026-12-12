import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { LabelRow } from "@/lib/labels/layout";

/** Product search for the label maker. Returns rows ready to print. */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 30, 1), 200);

  const products = await prisma.product
    .findMany({
      where: {
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" as const } },
                { productCode: { contains: q, mode: "insensitive" as const } },
                { upc: { contains: q, mode: "insensitive" as const } },
                { brand: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        productCode: true,
        upc: true,
        title: true,
        retailPrice: true,
        a1Price: true,
        qty: true,
        category: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: limit,
    })
    .catch(() => []);

  const rows = products.map((product) => ({
    id: product.id,
    title: product.title,
    qty: product.qty,
    label: {
      id: `product-${product.id}`,
      code: product.productCode ?? product.upc ?? "",
      dep: product.category?.name ?? "",
      retail: Number(product.retailPrice),
      price: Number(product.a1Price),
      copies: 1,
    } satisfies LabelRow,
  }));

  return NextResponse.json({ products: rows });
}

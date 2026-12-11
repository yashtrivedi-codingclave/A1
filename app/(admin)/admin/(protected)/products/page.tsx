import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { ProductsTableClient } from "./products-table-client";
import { ProductImportButton } from "./product-import-client";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string; q?: string; import?: string }>;
}

export default async function AdminProductsPage({ searchParams }: Props) {
  const { page = "1", q, import: importParam } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const take = 25;
  const skip = (pageNum - 1) * take;

  const where = {
    deletedAt: null,
    ...(q ? {
      OR: [
        { productCode: { contains: q, mode: "insensitive" as const } },
        { title: { contains: q, mode: "insensitive" as const } },
        { brand: { contains: q, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { name: true } },
        images: { select: { url: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], take: 1 },
      },
      orderBy: [{ createdAt: "desc" }, { slug: "asc" }],
      take,
      skip,
    }).catch(() => []),
    prisma.product.count({ where }).catch(() => 0),
  ]);

  const totalPages = Math.ceil(total / take);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-2xl">Products</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{total} total</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ProductImportButton initialOpen={importParam === "1"} />
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/admin/export?type=products${q ? `&q=${encodeURIComponent(q)}` : ""}`} download>
              <Download size={14} aria-hidden /> Export CSV
            </a>
          </Button>
          <Button variant="primary" size="sm" asChild>
            <Link href="/admin/products/new">
              <Plus size={15} aria-hidden /> Add Product
            </Link>
          </Button>
        </div>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search code, title, or brand…"
          className="flex h-9 flex-1 max-w-xs rounded border border-[var(--border)] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        />
        <Button type="submit" variant="outline" size="sm">Search</Button>
      </form>

      {/* Table with bulk select */}
      <ProductsTableClient page={pageNum} q={q} products={products.map((p) => ({
        id: p.id,
        productCode: p.productCode,
        title: p.title,
        slug: p.slug,
        brand: p.brand,
        imageUrl: p.images[0]?.url ?? null,
        condition: p.condition ?? "GOOD",
        a1Price: Number(p.a1Price),
        status: p.status,
        category: { name: p.category?.name ?? "—" },
      }))} />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center gap-3 justify-end text-sm">
          {pageNum > 1 && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/products?page=${pageNum - 1}${q ? `&q=${q}` : ""}`}>Previous</Link>
            </Button>
          )}
          <span className="text-[var(--muted-foreground)]">Page {pageNum} of {totalPages}</span>
          {pageNum < totalPages && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/products?page=${pageNum + 1}${q ? `&q=${q}` : ""}`}>Next</Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

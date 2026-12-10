import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { ConditionBadge } from "@/components/brand/condition-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus, Edit, Eye } from "lucide-react";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string; q?: string }>;
}

export default async function AdminProductsPage({ searchParams }: Props) {
  const { page = "1", q } = await searchParams;
  const take = 25;
  const skip = (Number(page) - 1) * take;

  const where = {
    deletedAt: null,
    ...(q ? {
      OR: [
        { title: { contains: q, mode: "insensitive" as const } },
        { brand: { contains: q, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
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
        <Button variant="primary" size="sm" asChild>
          <Link href="/admin/products/new">
            <Plus size={15} aria-hidden /> Add Product
          </Link>
        </Button>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search products…"
          className="flex h-9 flex-1 max-w-xs rounded border border-[var(--border)] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        />
        <Button type="submit" variant="outline" size="sm">Search</Button>
      </form>

      {/* Table */}
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Category</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Condition</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">A1 Price</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[var(--muted-foreground)]">
                  No products found
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--muted)]/50">
                  <td className="px-4 py-3">
                    <div className="font-medium line-clamp-1 max-w-xs">{p.title}</div>
                    {p.brand && <div className="text-xs text-[var(--muted-foreground)]">{p.brand}</div>}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">
                    {p.category?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <ConditionBadge condition={p.condition} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold">
                    {formatPrice(p.a1Price)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={p.status === "ACTIVE" ? "success" : p.status === "SOLD_OUT" ? "warning" : "default"}
                      size="sm"
                    >
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/shop/${p.slug}`} target="_blank" aria-label={`View ${p.title} on site`}>
                          <Eye size={14} aria-hidden />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.title}`}>
                          <Edit size={14} aria-hidden />
                        </Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center gap-3 justify-end text-sm">
          {Number(page) > 1 && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/products?page=${Number(page) - 1}${q ? `&q=${q}` : ""}`}>Previous</Link>
            </Button>
          )}
          <span className="text-[var(--muted-foreground)]">Page {page} of {totalPages}</span>
          {Number(page) < totalPages && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/admin/products?page=${Number(page) + 1}${q ? `&q=${q}` : ""}`}>Next</Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

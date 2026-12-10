import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DealRowActions } from "./deal-actions";
import { DealCreateForm } from "./deal-create-form";
import { Eye } from "lucide-react";
import Link from "next/link";

export const instant = false;

export default async function AdminDealsPage() {
  const [deals, products] = await Promise.all([
    prisma.deal.findMany({
      include: { products: { include: { product: { select: { title: true } } } } },
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
    prisma.product.findMany({
      where: { status: "ACTIVE", deletedAt: null },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
      take: 500,
    }).catch(() => []),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="font-display font-black text-2xl">Deals</h1>
        <DealCreateForm products={products} />
      </div>
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Type</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Products</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Ends At</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {deals.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-[var(--muted-foreground)]">No deals</td></tr>
            ) : (
              deals.map((d) => (
                <tr key={d.id} className="hover:bg-[var(--muted)]/50">
                  <td className="px-4 py-3 font-medium">{d.title}</td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">{d.type}</td>
                  <td className="px-4 py-3">
                    <Badge variant={d.isActive ? "success" : "default"} size="sm">
                      {d.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">{d.products.length}</td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">
                    {d.endsAt
                      ? new Date(d.endsAt).toLocaleDateString()
                      : "No expiry"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href="/deals" target="_blank" aria-label="View deals page">
                          <Eye size={14} aria-hidden />
                        </Link>
                      </Button>
                      <DealRowActions id={d.id} isActive={d.isActive} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

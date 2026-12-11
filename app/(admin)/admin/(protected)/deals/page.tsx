import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DealRowActions } from "./deal-actions";
import { DealCreateForm } from "./deal-create-form";
import { Eye } from "lucide-react";
import Link from "next/link";

export const instant = false;

export default async function AdminDealsPage() {
  const [deals, rawProducts] = await Promise.all([
    prisma.deal.findMany({
      include: {
        products: {
          include: { product: { select: { id: true, productCode: true, title: true, a1Price: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
    prisma.product.findMany({
      where: { status: "ACTIVE", deletedAt: null },
      select: { id: true, productCode: true, title: true, brand: true, a1Price: true, retailPrice: true },
      orderBy: { title: "asc" },
      take: 500,
    }).catch(() => []),
  ]);

  const products = rawProducts.map((p) => ({
    id: p.id,
    productCode: p.productCode,
    title: p.title,
    brand: p.brand,
    a1Price: Number(p.a1Price),
    retailPrice: Number(p.retailPrice),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-black text-2xl">Deals</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Run limited-time deals and deal prices on existing products.
          </p>
        </div>
        <DealCreateForm products={products} />
      </div>
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Type</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Products &amp; Deal Price</th>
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
                  <td className="px-4 py-3 font-medium">
                    <div>{d.title}</div>
                    {d.bannerText && (
                      <div className="text-xs text-[var(--accent)] font-semibold">{d.bannerText}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">{d.type.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3">
                    <Badge variant={d.isActive ? "success" : "default"} size="sm">
                      {d.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {d.products.length === 0 ? (
                      <span className="text-xs text-[var(--muted-foreground)]">No products</span>
                    ) : (
                      <div className="flex flex-col gap-0.5 max-w-xs">
                        {d.products.slice(0, 3).map((dp) => (
                          <div key={dp.id} className="text-xs truncate">
                            {dp.product.productCode && (
                              <span className="mr-1.5 rounded bg-[var(--muted)] px-1 py-0.5 font-mono text-[10px] font-semibold text-[var(--navy-800)]">
                                {dp.product.productCode}
                              </span>
                            )}
                            <span className="font-medium">{dp.product.title}</span>{" "}
                            <span className="font-mono text-[var(--accent)]">
                              ({dp.dealPrice != null ? `$${Number(dp.dealPrice).toFixed(2)}` : `$${Number(dp.product.a1Price).toFixed(2)}`})
                            </span>
                          </div>
                        ))}
                        {d.products.length > 3 && (
                          <span className="text-[11px] text-[var(--muted-foreground)]">
                            +{d.products.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </td>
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
                      <DealRowActions
                        products={products}
                        deal={{
                          id: d.id,
                          title: d.title,
                          type: d.type,
                          startsAt: d.startsAt.toISOString(),
                          endsAt: d.endsAt.toISOString(),
                          description: d.description,
                          bannerText: d.bannerText,
                          isActive: d.isActive,
                          items: d.products.map((dp) => ({
                            productId: dp.productId,
                            dealPrice: dp.dealPrice != null ? Number(dp.dealPrice) : null,
                          })),
                        }}
                      />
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

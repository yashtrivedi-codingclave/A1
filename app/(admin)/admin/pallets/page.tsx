import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Eye } from "lucide-react";

export const instant = false;

export default async function AdminPalletsPage() {
  const pallets = await prisma.pallet
    .findMany({
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Pallets</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{pallets.length} pallets</p>
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Pallet ID</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Title</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">Units</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">Total Retail</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">A1 Price</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Savings</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {pallets.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[var(--muted-foreground)]">
                  No pallets yet
                </td>
              </tr>
            ) : (
              pallets.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--muted)]/50">
                  <td className="px-4 py-3 font-mono text-xs text-[var(--muted-foreground)]">
                    {p.palletId}
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="font-medium line-clamp-1">{p.title}</p>
                    {p.theme && <p className="text-xs text-[var(--muted-foreground)]">{p.theme}</p>}
                  </td>
                  <td className="px-4 py-3 text-right">{p.unitCount}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {p.totalRetail != null ? formatPrice(p.totalRetail) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[var(--accent)]">
                    {p.a1Price != null ? formatPrice(p.a1Price) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {p.totalRetail != null && p.a1Price != null && (
                      <SavingsBadge retail={p.totalRetail} a1={p.a1Price} />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        p.status === "AVAILABLE" ? "success" :
                        p.status === "RESERVED"  ? "warning" :
                        p.status === "SOLD"       ? "default" : "outline"
                      }
                      size="sm"
                    >
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/admin/pallets/${p.id}`} aria-label={`View pallet ${p.palletId}`}>
                        <Eye size={14} aria-hidden />
                      </Link>
                    </Button>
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

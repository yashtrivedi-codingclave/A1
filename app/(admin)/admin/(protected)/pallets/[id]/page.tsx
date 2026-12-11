import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PalletEditForm } from "../pallet-manage";

export const instant = false;

export default async function AdminPalletDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { id } = await params;
  const pallet = await prisma.pallet
    .findUnique({
      where: { id },
      include: { items: { orderBy: { createdAt: "asc" }, take: 200 } },
    })
    .catch(() => null);

  if (!pallet) notFound();

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/pallets">
              <ArrowLeft size={14} aria-hidden /> Back
            </Link>
          </Button>
          <div>
            <h1 className="font-display font-black text-2xl">{pallet.title}</h1>
            <p className="font-mono text-xs text-[var(--muted-foreground)]">{pallet.palletId}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/pallets" target="_blank">View Public Pallets Page</Link>
        </Button>
      </div>

      <PalletEditForm
        pallet={{
          id: pallet.id,
          palletId: pallet.palletId,
          title: pallet.title,
          theme: pallet.theme,
          unitCount: pallet.unitCount,
          totalRetail: Number(pallet.totalRetail ?? 0),
          a1Price: Number(pallet.a1Price ?? 0),
          notes: pallet.notes,
          status: pallet.status,
        }}
      />

      {pallet.items.length > 0 && (
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
          <div className="border-b border-[var(--border)] bg-[var(--muted)] px-4 py-3">
            <h2 className="font-semibold text-sm">Manifest Items ({pallet.items.length})</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
                <th className="px-4 py-2">Item #</th>
                <th className="px-4 py-2">Description</th>
                <th className="px-4 py-2 text-right">Qty</th>
                <th className="px-4 py-2 text-right">Retail</th>
                <th className="px-4 py-2 text-right">A1LB Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {pallet.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 font-mono text-xs text-[var(--muted-foreground)]">{item.itemNumber}</td>
                  <td className="px-4 py-2">{item.description}</td>
                  <td className="px-4 py-2 text-right">{item.qty}</td>
                  <td className="px-4 py-2 text-right font-mono">{formatPrice(item.retailPrice)}</td>
                  <td className="px-4 py-2 text-right font-mono font-semibold text-[var(--accent)]">{formatPrice(item.a1Price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


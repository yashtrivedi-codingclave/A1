import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { Button } from "@/components/ui/button";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Eye } from "lucide-react";
import {
  CreatePalletForm,
  EditPalletButton,
  ImportPalletsCsvButton,
  PalletStatusSelect,
  DeletePalletButton,
} from "./pallet-manage";

export const instant = false;

interface Props {
  searchParams: Promise<{ q?: string; import?: string }>;
}

export default async function AdminPalletsPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { q, import: importParam } = await searchParams;

  const pallets = await prisma.pallet
    .findMany({
      where: q ? {
        OR: [
          { palletId: { contains: q, mode: "insensitive" } },
          { title: { contains: q, mode: "insensitive" } },
        ],
      } : undefined,
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-black text-2xl">Pallets</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{pallets.length} pallets</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ImportPalletsCsvButton initialOpen={importParam === "1"} />
          <CreatePalletForm />
        </div>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by pallet ID or title…"
          className="flex-1 rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
        />
        <button type="submit" className="rounded-[var(--radius)] bg-[var(--navy-900)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--navy-800)]">
          Search
        </button>
        {q && (
          <Link href="/admin/pallets" className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--muted)]">
            Clear
          </Link>
        )}
      </form>

      {/* Mobile card view */}
      <div className="flex flex-col gap-3 md:hidden">
        {pallets.length === 0 ? (
          <p className="text-center py-10 text-[var(--muted-foreground)]">No pallets yet</p>
        ) : pallets.map((p) => (
          <div key={p.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-sm line-clamp-1">{p.title}</p>
                {p.theme && <p className="text-xs text-[var(--muted-foreground)]">{p.theme}</p>}
                <p className="font-mono text-xs text-[var(--muted-foreground)] mt-0.5">{p.palletId}</p>
              </div>
              <PalletStatusSelect id={p.id} currentStatus={p.status} />
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="flex flex-col gap-0.5 text-xs text-[var(--muted-foreground)]">
                <span>{p.unitCount} units · Retail: {p.totalRetail != null ? formatPrice(p.totalRetail) : "—"}</span>
                <span className="font-bold text-[var(--accent)] text-sm">{p.a1Price != null ? formatPrice(p.a1Price) : "—"}</span>
              </div>
              {p.totalRetail != null && p.a1Price != null && (
                <SavingsBadge retail={p.totalRetail} a1={p.a1Price} />
              )}
            </div>
            <div className="flex items-center gap-1 justify-end">
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/admin/pallets/${p.id}`} aria-label={`View pallet ${p.palletId}`}><Eye size={14} /></Link>
              </Button>
              <EditPalletButton
                pallet={{
                  id: p.id,
                  palletId: p.palletId,
                  title: p.title,
                  theme: p.theme,
                  unitCount: p.unitCount,
                  totalRetail: Number(p.totalRetail ?? 0),
                  a1Price: Number(p.a1Price ?? 0),
                  notes: p.notes,
                  status: p.status,
                }}
              />
              <DeletePalletButton id={p.id} palletId={p.palletId} />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Pallet ID</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Title</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">Units</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">Total Retail</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">A1LB Price</th>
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
                    <PalletStatusSelect id={p.id} currentStatus={p.status} />
                  </td>
                  <td className="px-4 py-3 flex items-center gap-1">
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/admin/pallets/${p.id}`} aria-label={`View pallet ${p.palletId}`}>
                        <Eye size={14} aria-hidden />
                      </Link>
                    </Button>
                    <EditPalletButton
                      pallet={{
                        id: p.id,
                        palletId: p.palletId,
                        title: p.title,
                        theme: p.theme,
                        unitCount: p.unitCount,
                        totalRetail: Number(p.totalRetail ?? 0),
                        a1Price: Number(p.a1Price ?? 0),
                        notes: p.notes,
                        status: p.status,
                      }}
                    />
                    <DeletePalletButton id={p.id} palletId={p.palletId} />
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

import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { LeadStatusSelect } from "./lead-actions";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}

export default async function AdminLeadsPage({ searchParams }: Props) {
  const { page = "1", status, q } = await searchParams;
  const take = 30;
  const skip = (Number(page) - 1) * take;

  const where = {
    ...(status ? { status: status as "NEW" | "CONTACTED" | "CLOSED" } : {}),
    ...(q ? {
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { email: { contains: q, mode: "insensitive" as const } },
        { message: { contains: q, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
      skip,
    }).catch(() => []),
    prisma.lead.count({ where }).catch(() => 0),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-2xl">Leads / Messages</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{total} total</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`/api/admin/export?type=leads${status ? `&status=${encodeURIComponent(status)}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`} download>
            <Download size={14} aria-hidden /> Export CSV
          </a>
        </Button>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name, email, message…"
          className="flex-1 rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
        />
        <button type="submit" className="rounded-[var(--radius)] bg-[var(--navy-900)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--navy-800)]">
          Search
        </button>
        {q && (
          <a href={status ? `/admin/leads?status=${status}` : "/admin/leads"} className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--muted)]">
            Clear
          </a>
        )}
      </form>

      <div className="flex gap-2 flex-wrap">
        {["", "NEW", "CONTACTED", "CLOSED"].map((s) => (
          <a
            key={s || "all"}
            href={s ? `/admin/leads?status=${s}` : "/admin/leads"}
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              status === (s || undefined) || (!status && !s)
                ? "bg-[var(--navy-900)] text-white"
                : "bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--border)]"
            }`}
          >
            {s || "All"}
          </a>
        ))}
      </div>

      {/* Mobile card view */}
      <div className="flex flex-col gap-3 sm:hidden">
        {leads.length === 0 ? (
          <p className="text-center py-10 text-[var(--muted-foreground)]">No leads found</p>
        ) : leads.map((lead) => (
          <div key={lead.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-sm">{lead.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{lead.email}</p>
              </div>
              <LeadStatusSelect id={lead.id} current={lead.status} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{lead.type}</p>
            {lead.message && <p className="text-sm text-[var(--muted-foreground)] line-clamp-2">{lead.message}</p>}
            <p className="text-xs text-[var(--muted-foreground)]">
              {new Date(lead.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </p>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Type / Message</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-[var(--muted-foreground)]">
                  No leads found
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-[var(--muted)]/50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{lead.name}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{lead.email}</p>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{lead.type}</p>
                    {lead.message && (
                      <p className="text-sm line-clamp-1 mt-0.5">
                        {lead.message}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <LeadStatusSelect id={lead.id} current={lead.status} />
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)] whitespace-nowrap">
                    {new Date(lead.createdAt).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                    })}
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


import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string; status?: string }>;
}

export default async function AdminLeadsPage({ searchParams }: Props) {
  const { page = "1", status } = await searchParams;
  const take = 30;
  const skip = (Number(page) - 1) * take;

  const where = status ? { status: status as "NEW" | "CONTACTED" | "CLOSED" } : {};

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
      <div>
        <h1 className="font-display font-black text-2xl">Leads / Messages</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{total} total</p>
      </div>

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

      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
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
                    <Badge
                      variant={
                        lead.status === "NEW" ? "red" :
                        lead.status === "CONTACTED" ? "success" :
                        "outline"
                      }
                      size="sm"
                    >
                      {lead.status}
                    </Badge>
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

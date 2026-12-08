import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminAuditPage({ searchParams }: Props) {
  const { page = "1" } = await searchParams;
  const take = 50;
  const skip = (Number(page) - 1) * take;

  const [logs, total] = await Promise.all([
    prisma.auditLog
      .findMany({
        orderBy: { createdAt: "desc" },
        take,
        skip,
      })
      .catch(() => []),
    prisma.auditLog.count().catch(() => 0),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Audit Log</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{total} entries</p>
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">When</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Action</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Model</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-[var(--muted-foreground)]">
                  No audit logs yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--muted)]/50">
                  <td className="px-4 py-3 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        log.action === "CREATE" ? "success" :
                        log.action === "DELETE" ? "destructive" :
                        "outline"
                      }
                      size="sm"
                    >
                      {log.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{log.entity}</td>
                  <td className="px-4 py-3 text-xs text-[var(--muted-foreground)] font-mono">
                    {log.userId ?? "system"}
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

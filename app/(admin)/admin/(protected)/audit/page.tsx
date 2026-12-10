import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string; action?: string; entity?: string }>;
}

export default async function AdminAuditPage({ searchParams }: Props) {
  const { page = "1", action, entity } = await searchParams;
  const take = 50;
  const skip = (Number(page) - 1) * take;

  const where = {
    ...(action ? { action } : {}),
    ...(entity ? { entity: { contains: entity, mode: "insensitive" as const } } : {}),
  };

  const [logs, total, entities] = await Promise.all([
    prisma.auditLog
      .findMany({ where, orderBy: { createdAt: "desc" }, take, skip })
      .catch(() => []),
    prisma.auditLog.count({ where }).catch(() => 0),
    prisma.auditLog.findMany({ select: { entity: true }, distinct: ["entity"] }).catch(() => []),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Audit Log</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{total} entries</p>
      </div>

      {/* Filters */}
      <form method="GET" className="flex gap-2 flex-wrap">
        <select
          name="action"
          defaultValue={action ?? ""}
          className="rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
        >
          <option value="">All actions</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
        </select>
        <select
          name="entity"
          defaultValue={entity ?? ""}
          className="rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
        >
          <option value="">All models</option>
          {entities.map((e) => (
            <option key={e.entity} value={e.entity}>{e.entity}</option>
          ))}
        </select>
        <button type="submit" className="rounded-[var(--radius)] bg-[var(--navy-900)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--navy-800)]">
          Filter
        </button>
        {(action || entity) && (
          <a href="/admin/audit" className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--muted)]">
            Clear
          </a>
        )}
      </form>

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

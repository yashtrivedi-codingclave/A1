import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { SubscriberActions } from "./subscriber-actions";

export const instant = false;

interface Props {
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}

const PAGE_SIZE = 30;
const FILTERS = [
  { value: "", label: "All" },
  { value: "active", label: "Subscribed" },
  { value: "unsubscribed", label: "Unsubscribed" },
];

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default async function AdminNewsletterPage({ searchParams }: Props) {
  const { page = "1", status = "", q = "" } = await searchParams;
  const pageNumber = Math.max(1, Number(page) || 1);
  const search = q.trim();

  const where = {
    ...(status === "active" ? { unsubscribedAt: null } : status === "unsubscribed" ? { unsubscribedAt: { not: null } } : {}),
    ...(search ? { email: { contains: search, mode: "insensitive" as const } } : {}),
  };
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [subscribers, total, all, active, recent] = await Promise.all([
    prisma.subscriber.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE_SIZE, skip: (pageNumber - 1) * PAGE_SIZE }).catch(() => []),
    prisma.subscriber.count({ where }).catch(() => 0),
    prisma.subscriber.count().catch(() => 0),
    prisma.subscriber.count({ where: { unsubscribedAt: null } }).catch(() => 0),
    prisma.subscriber.count({ where: { createdAt: { gte: weekAgo }, unsubscribedAt: null } }).catch(() => 0),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (overrides: Record<string, string>) => {
    const params = new URLSearchParams();
    const next = { status, q: search, page: "1", ...overrides };
    for (const [key, value] of Object.entries(next)) if (value && !(key === "page" && value === "1")) params.set(key, value);
    const query = params.toString();
    return `/admin/newsletter${query ? `?${query}` : ""}`;
  };
  const exportHref = `/api/admin/export?type=subscribers${status ? `&status=${encodeURIComponent(status)}` : ""}${search ? `&q=${encodeURIComponent(search)}` : ""}`;

  const stats = [
    { label: "Total signups", value: all },
    { label: "Subscribed", value: active },
    { label: "Unsubscribed", value: all - active },
    { label: "New (7 days)", value: recent },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black">Newsletter</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Emails collected from the website footer. Only people who ticked the consent box are saved.</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={exportHref} download>
            <Download size={14} aria-hidden /> Export CSV
          </a>
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{stat.label}</dt>
            <dd className="mt-1 font-display text-2xl font-black">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <form method="GET" className="flex gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          name="q"
          defaultValue={search}
          placeholder="Search email…"
          className="flex-1 rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
        />
        <button type="submit" className="rounded-[var(--radius)] bg-[var(--navy-900)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--navy-800)]">
          Search
        </button>
        {search && (
          <a href={link({ q: "" })} className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--muted)]">
            Clear
          </a>
        )}
      </form>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <a
            key={filter.value || "all"}
            href={link({ status: filter.value })}
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              status === filter.value ? "bg-[var(--navy-900)] text-white" : "bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--border)]"
            }`}
          >
            {filter.label}
          </a>
        ))}
      </div>

      <div className="overflow-x-auto rounded-[var(--radius)] border border-[var(--border)] bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="px-4 py-3 text-left font-semibold text-[var(--muted-foreground)]">Email</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--muted-foreground)]">Source</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--muted-foreground)]">Subscribed</th>
              <th className="px-4 py-3 text-right font-semibold text-[var(--muted-foreground)]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {subscribers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-[var(--muted-foreground)]">
                  {search || status ? "No subscribers match this filter." : "No subscribers yet. Signups from the website footer will appear here."}
                </td>
              </tr>
            ) : (
              subscribers.map((subscriber) => {
                const isActive = !subscriber.unsubscribedAt;
                return (
                  <tr key={subscriber.id} className="hover:bg-[var(--muted)]/50">
                    <td className="px-4 py-3 font-medium">{subscriber.email}</td>
                    <td className="px-4 py-3 capitalize text-[var(--muted-foreground)]">{subscriber.source ?? "website"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${isActive ? "bg-green-50 text-green-700" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                        {isActive ? "Subscribed" : `Unsubscribed ${formatDate(subscriber.unsubscribedAt!)}`}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[var(--muted-foreground)]">{formatDate(subscriber.createdAt)}</td>
                    <td className="px-4 py-3">
                      <SubscriberActions id={subscriber.id} email={subscriber.email ?? "this subscriber"} active={isActive} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
          <span className="text-[var(--muted-foreground)]">Page {pageNumber} of {pages} · {total} results</span>
          <div className="flex gap-2">
            {pageNumber > 1 && (
              <a href={link({ page: String(pageNumber - 1) })} className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-1.5 font-medium hover:bg-[var(--muted)]">Previous</a>
            )}
            {pageNumber < pages && (
              <a href={link({ page: String(pageNumber + 1) })} className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-1.5 font-medium hover:bg-[var(--muted)]">Next</a>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

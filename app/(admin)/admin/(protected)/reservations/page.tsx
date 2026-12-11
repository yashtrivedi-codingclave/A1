import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { ReservationActions } from "./reservation-actions";
import { expirePendingReservations } from "@/lib/reservations";

export const instant = false;

function statusVariant(status: string, expired: boolean) {
  if (expired && status === "PENDING") return "destructive";
  switch (status) {
    case "PENDING":   return "warning";
    case "FULFILLED": return "success";
    case "CANCELLED": return "default";
    case "EXPIRED":   return "destructive";
    default:          return "default";
  }
}

function statusLabel(status: string, expired: boolean) {
  if (expired && status === "PENDING") return "Expired";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function timeLeft(expiresAt: Date) {
  const diff = expiresAt.getTime() - Date.now();
  if (diff <= 0) return null;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

export default async function AdminReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { status: filterStatus, q } = await searchParams;
  const search = q?.trim() ?? "";

  // Auto-expire pending reservations and release tracked stock.
  await expirePendingReservations().catch(() => null);

  const statusFilter = filterStatus && filterStatus !== "ALL"
    ? { status: filterStatus as "PENDING" | "FULFILLED" | "CANCELLED" | "EXPIRED" }
    : {};

  const searchFilter = search
    ? {
        OR: [
          { name:  { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
          { phone: { contains: search, mode: "insensitive" as const } },
          { product: { productCode: { contains: search, mode: "insensitive" as const } } },
          { product: { title: { contains: search, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const where = { ...statusFilter, ...searchFilter };

  const reservations = await prisma.reservation.findMany({
    where,
    include: { product: { select: { productCode: true, title: true, isFeatured: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  }).catch(() => []);

  const counts = await prisma.reservation.groupBy({
    by: ["status"],
    _count: true,
  }).catch(() => []);

  const countMap = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const totalPending = countMap["PENDING"] ?? 0;

  const FILTERS = [
    { label: "All",       value: "ALL" },
    { label: "Active",    value: "PENDING" },
    { label: "Fulfilled", value: "FULFILLED" },
    { label: "Cancelled", value: "CANCELLED" },
    { label: "Expired",   value: "EXPIRED" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-2xl flex items-center gap-3">
            Reservations
            {totalPending > 0 && (
              <span className="rounded-full bg-[var(--accent)] text-white text-xs font-bold px-2 py-0.5">
                {totalPending} active
              </span>
            )}
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Items customers have reserved — 24-hour hold policy
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`/api/admin/export?type=reservations${filterStatus ? `&status=${encodeURIComponent(filterStatus)}` : ""}`} download>
            <Download size={14} aria-hidden /> Export CSV
          </a>
        </Button>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-2">
        <input
          name="q"
          defaultValue={search}
          placeholder="Search by name, email, phone, product…"
          className="flex-1 rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
        />
        {filterStatus && <input type="hidden" name="status" value={filterStatus} />}
        <Button type="submit" variant="outline" size="sm">Search</Button>
        {search && (
          <a href={`/admin/reservations${filterStatus ? `?status=${filterStatus}` : ""}`}>
            <Button type="button" variant="ghost" size="sm">Clear</Button>
          </a>
        )}
      </form>

      {/* Filter tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {FILTERS.map(({ label, value }) => (
          <a
            key={value}
            href={`/admin/reservations${value !== "ALL" ? `?status=${value}` : ""}${search ? `${value !== "ALL" ? "&" : "?"}q=${encodeURIComponent(search)}` : ""}`}
            className={[
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              (filterStatus ?? "ALL") === value
                ? "bg-[var(--navy-900)] text-white"
                : "bg-white border border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]",
            ].join(" ")}
          >
            {label}
            {value !== "ALL" && countMap[value] ? ` (${countMap[value]})` : ""}
          </a>
        ))}
      </div>

      {/* Mobile card view */}
      <div className="flex flex-col gap-3 md:hidden">
        {reservations.length === 0 ? (
          <p className="text-center py-10 text-[var(--muted-foreground)]">No reservations found</p>
        ) : reservations.map((r) => {
          const expired = r.status === "PENDING" && r.expiresAt < new Date();
          const left = timeLeft(r.expiresAt);
          return (
            <div key={r.id} className={["rounded-[var(--radius)] border bg-white p-4 flex flex-col gap-2", expired ? "border-red-200 bg-red-50/40" : "border-[var(--border)]"].join(" ")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{r.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{r.phone} · {r.email}</p>
                </div>
                <Badge variant={statusVariant(r.status, expired)} size="sm">{statusLabel(r.status, expired)}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {r.product.productCode && (
                  <span className="rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--navy-800)]">
                    {r.product.productCode}
                  </span>
                )}
                <p className="text-sm font-medium line-clamp-1">{r.product.title}</p>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
                <span>Hold until: {r.expiresAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })} {r.expiresAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}</span>
                {left && <span className="text-[var(--red-600)] font-medium">{left}</span>}
              </div>
              <ReservationActions reservationId={r.id} status={expired ? "EXPIRED" : r.status} />
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Customer</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Product</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Reserved</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Hold Until</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {reservations.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[var(--muted-foreground)]">
                  No reservations found
                </td>
              </tr>
            ) : (
              reservations.map((r) => {
                const expired = r.status === "PENDING" && r.expiresAt < new Date();
                const left    = timeLeft(r.expiresAt);

                return (
                  <tr key={r.id} className={["hover:bg-[var(--muted)]/50", expired ? "bg-red-50/40" : ""].join(" ")}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">{r.phone}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">{r.email}</div>
                      {r.notes && (
                        <div className="text-xs italic text-[var(--muted-foreground)] mt-0.5 max-w-[160px] truncate" title={r.notes}>
                          &ldquo;{r.notes}&rdquo;
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {r.product.productCode && (
                        <span className="mb-1 inline-block rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--navy-800)]">
                          {r.product.productCode}
                        </span>
                      )}
                      <div className="font-medium line-clamp-2 max-w-[200px]">{r.product.title}</div>
                      {r.product.isFeatured && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">Top Seller</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)] whitespace-nowrap text-xs">
                      {r.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}{" "}
                      {r.createdAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">
                      <div className={expired ? "text-red-600 font-semibold" : "text-[var(--foreground)]"}>
                        {r.expiresAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}{" "}
                        {r.expiresAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                      </div>
                      {left && <div className="text-[var(--red-600)] text-[10px] font-medium">{left}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(r.status, expired)} size="sm">
                        {statusLabel(r.status, expired)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <ReservationActions
                        reservationId={r.id}
                        status={expired ? "EXPIRED" : r.status}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { Package, Archive, MessageSquare, Star, CalendarCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { DashboardChart } from "./dashboard-chart";
import { connection } from "next/server";

export const instant = false;

export default async function AdminDashboard() {
  await connection();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [productCount, palletCount, pendingLeads, pendingReviews, pendingReservations, recentLeads, recentReservations, reservations30d, leads30d] =
    await Promise.all([
      prisma.product.count({ where: { status: "ACTIVE", deletedAt: null } }).catch(() => 0),
      prisma.pallet.count({ where: { status: "AVAILABLE" } }).catch(() => 0),
      prisma.lead.count({ where: { status: "NEW" } }).catch(() => 0),
      prisma.review.count({ where: { isApproved: false } }).catch(() => 0),
      prisma.reservation.count({ where: { status: "PENDING" } }).catch(() => 0),
      prisma.lead
        .findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, take: 5 })
        .catch(() => []),
      prisma.reservation
        .findMany({ where: { status: "PENDING" }, include: { product: { select: { title: true } } }, orderBy: { createdAt: "desc" }, take: 5 })
        .catch(() => []),
      prisma.reservation
        .findMany({ where: { createdAt: { gte: thirtyDaysAgo } }, select: { createdAt: true }, orderBy: { createdAt: "asc" } })
        .catch(() => []),
      prisma.lead
        .findMany({ where: { createdAt: { gte: thirtyDaysAgo } }, select: { createdAt: true }, orderBy: { createdAt: "asc" } })
        .catch(() => []),
    ]);

  // Build 30-day daily buckets
  const chartData = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(thirtyDaysAgo);
    d.setDate(d.getDate() + i + 1);
    const dateStr = d.toISOString().split("T")[0];
    return {
      date: dateStr,
      reservations: reservations30d.filter((r) => r.createdAt.toISOString().split("T")[0] === dateStr).length,
      leads: leads30d.filter((l) => l.createdAt.toISOString().split("T")[0] === dateStr).length,
    };
  });

  const stats = [
    { label: "Active Products",      value: productCount,        Icon: Package,       color: "text-[var(--navy-600)]",  href: "/admin/products" },
    { label: "Available Pallets",    value: palletCount,         Icon: Archive,       color: "text-[var(--navy-500)]",  href: "/admin/pallets" },
    { label: "Unread Leads",         value: pendingLeads,        Icon: MessageSquare, color: "text-[var(--red-600)]",   href: "/admin/leads?status=NEW" },
    { label: "Active Reservations",  value: pendingReservations, Icon: CalendarCheck, color: "text-[var(--red-500)]",   href: "/admin/reservations?status=PENDING" },
    { label: "Pending Reviews",      value: pendingReviews,      Icon: Star,          color: "text-[var(--silver-500)]",href: "/admin/reviews" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Dashboard</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Welcome back. Here&apos;s what&apos;s happening at A1.
        </p>
      </div>

      {/* 30-day chart */}
      <DashboardChart data={chartData} />

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map(({ label, value, Icon, color, href }) => (
          <Link key={label} href={href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-start justify-between p-4">
                <div>
                  <p className="text-xs text-[var(--muted-foreground)] font-medium">{label}</p>
                  <p className="text-3xl font-black mt-1">{value}</p>
                </div>
                <div className={`rounded-lg p-2 bg-[var(--muted)] ${color}`}>
                  <Icon size={20} aria-hidden />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent leads */}
        {recentLeads.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Recent Leads</CardTitle>
              <Link href="/admin/leads?status=NEW" className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]">View all →</Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-[var(--border)]">
                {recentLeads.map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{lead.name}</p>
                      <p className="text-xs text-[var(--muted-foreground)] truncate">{lead.type}</p>
                    </div>
                    <div className="shrink-0 text-xs text-[var(--muted-foreground)]">
                      {new Date(lead.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent reservations */}
        {recentReservations.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Active Reservations</CardTitle>
              <Link href="/admin/reservations?status=PENDING" className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]">View all →</Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-[var(--border)]">
                {recentReservations.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{r.name}</p>
                      <p className="text-xs text-[var(--muted-foreground)] truncate">{r.product.title}</p>
                    </div>
                    <Badge variant="warning" size="sm">Pending</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

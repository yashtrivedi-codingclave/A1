import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { Package, Archive, MessageSquare, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const instant = false;

export default async function AdminDashboard() {
  const [productCount, palletCount, pendingLeads, pendingReviews, recentLeads] =
    await Promise.all([
      prisma.product.count({ where: { status: "ACTIVE", deletedAt: null } }).catch(() => 0),
      prisma.pallet.count({ where: { status: "AVAILABLE" } }).catch(() => 0),
      prisma.lead.count({ where: { status: "NEW" } }).catch(() => 0),
      prisma.review.count({ where: { isApproved: false } }).catch(() => 0),
      prisma.lead
        .findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, take: 5 })
        .catch(() => []),
    ]);

  const stats = [
    { label: "Active Products", value: productCount, Icon: Package,       color: "text-[var(--navy-600)]" },
    { label: "Available Pallets", value: palletCount, Icon: Archive,       color: "text-[var(--navy-500)]" },
    { label: "Unread Leads",     value: pendingLeads, Icon: MessageSquare, color: "text-[var(--red-600)]" },
    { label: "Pending Reviews",  value: pendingReviews, Icon: Star,        color: "text-[var(--silver-500)]" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Dashboard</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Welcome back. Here&apos;s what&apos;s happening at A1.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, color }) => (
          <Card key={label}>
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
        ))}
      </div>

      {/* Recent leads */}
      {recentLeads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Leads</CardTitle>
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
    </div>
  );
}

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AdminSidebar } from "./admin-sidebar";
import { AdminNavProvider } from "./admin-nav-context";
import { AdminMobileMenuButton } from "./admin-mobile-menu-button";
import { PushToggle } from "./push-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AdminSidebarWithBadges() {
  const [newLeads, pendingReservations, pendingReviews] = await Promise.all([
    prisma.lead.count({ where: { status: "NEW" } }).catch(() => 0),
    prisma.reservation.count({ where: { status: "PENDING" } }).catch(() => 0),
    prisma.review.count({ where: { isApproved: false } }).catch(() => 0),
  ]);
  return (
    <AdminSidebar
      badges={{
        leads: newLeads,
        reservations: pendingReservations,
        reviews: pendingReviews,
      }}
    />
  );
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // Re-check authentication server-side on every admin page
  if (!session?.user) {
    redirect("/admin/login");
  }

  return (
      <AdminNavProvider>
        <div className="flex min-h-svh bg-[var(--muted)]">
        <Suspense
          fallback={
            <aside
              aria-label="Loading admin navigation"
              className="hidden lg:flex w-56 shrink-0 flex-col gap-2 border-r border-[var(--border)] bg-white p-4"
            >
              <Skeleton className="mb-3 h-8 w-36" />
              {Array.from({ length: 9 }, (_, idx) => (
                <Skeleton key={idx} className="h-9 w-full rounded-lg" />
              ))}
            </aside>
          }
        >
          <AdminSidebarWithBadges />
        </Suspense>
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 justify-between border-b border-[var(--border)] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-2 min-w-0">
              <AdminMobileMenuButton />
              <h1 className="font-semibold text-sm text-[var(--foreground)] truncate">
                A1 Liquidation · Admin
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <PushToggle />
              <span className="text-xs text-[var(--muted-foreground)] hidden sm:inline">
                {session.user.email}
              </span>
              <form action="/api/auth/signout" method="POST">
                <button
                  type="submit"
                  className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                >
                  Sign out
                </button>
              </form>
            </div>
          </header>

          <main id="admin-main" className="flex-1 overflow-auto p-4 sm:p-6">
            {children}
          </main>
        </div>
        </div>
      </AdminNavProvider>
  );
}

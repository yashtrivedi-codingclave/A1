"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, Tags, Archive,
  Tag, Users, MessageSquare, Star, Image,
  Settings, FileText, Upload, LogOut, Palette, CalendarCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "next-auth/react";
import { useAdminNav } from "./admin-nav-context";

const NAV = [
  { href: "/admin",              label: "Dashboard",     Icon: LayoutDashboard,  exact: true },
  { href: "/admin/products",     label: "Products",      Icon: Package },
  { href: "/admin/categories",   label: "Categories",    Icon: Tags },
  { href: "/admin/pallets",      label: "Pallets",       Icon: Archive },
  { href: "/admin/import",       label: "CSV Import",    Icon: Upload },
  { href: "/admin/deals",        label: "Deals",         Icon: Tag },
  { href: "/admin/reservations", label: "Reservations",  Icon: CalendarCheck },
  { href: "/admin/leads",        label: "Leads",         Icon: MessageSquare },
  { href: "/admin/reviews",      label: "Reviews",       Icon: Star },
  { href: "/admin/media",        label: "Media",         Icon: Image },
  { href: "/admin/users",        label: "Users",         Icon: Users },
  { href: "/admin/theme",        label: "Theme",         Icon: Palette },
  { href: "/admin/settings",     label: "Settings",      Icon: Settings },
  { href: "/admin/audit",        label: "Audit Log",     Icon: FileText },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { open, setOpen } = useAdminNav();

  const navItems = NAV.map(({ href, label, Icon, exact }) => {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return (
      <li key={href}>
        <Link
          href={href}
          onClick={() => setOpen(false)}
          className={cn(
            "flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-sm font-medium transition-colors",
            active
              ? "bg-[var(--navy-900)] text-white"
              : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          )}
          aria-current={active ? "page" : undefined}
        >
          <Icon size={15} aria-hidden />
          {label}
        </Link>
      </li>
    );
  });

  const signOutBtn = (
    <button
      onClick={() => signOut({ callbackUrl: "/admin/login" })}
      className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] hover:bg-red-50 hover:text-red-700 transition-colors"
    >
      <LogOut size={15} aria-hidden />
      Sign Out
    </button>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 shrink-0 flex-col border-r border-[var(--border)] bg-white">
        <div className="flex h-14 items-center border-b border-[var(--border)] px-4">
          <span className="font-display font-black text-[var(--navy-900)]">A1</span>
          <span className="ml-1.5 text-xs text-[var(--muted-foreground)] font-medium">Admin</span>
        </div>
        <nav className="flex-1 overflow-y-auto py-3 px-2" aria-label="Admin navigation">
          <ul className="flex flex-col gap-0.5">{navItems}</ul>
        </nav>
        <div className="border-t border-[var(--border)] p-2">{signOutBtn}</div>
      </aside>

      {/* Mobile drawer overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          onClick={() => setOpen(false)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40" />

          {/* Drawer */}
          <aside
            className="absolute left-0 top-0 h-full w-64 flex flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
              <div>
                <span className="font-display font-black text-[var(--navy-900)]">A1</span>
                <span className="ml-1.5 text-xs text-[var(--muted-foreground)] font-medium">Admin</span>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
                aria-label="Close navigation"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 px-2" aria-label="Admin navigation">
              <ul className="flex flex-col gap-0.5">{navItems}</ul>
            </nav>
            <div className="border-t border-[var(--border)] p-2">{signOutBtn}</div>
          </aside>
        </div>
      )}
    </>
  );
}

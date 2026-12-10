"use client";
import { Menu } from "lucide-react";
import { useAdminNav } from "./admin-nav-context";

export function AdminMobileMenuButton() {
  const { setOpen } = useAdminNav();
  return (
    <button
      className="lg:hidden p-1.5 rounded text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition-colors"
      onClick={() => setOpen(true)}
      aria-label="Open navigation"
    >
      <Menu size={18} aria-hidden />
    </button>
  );
}

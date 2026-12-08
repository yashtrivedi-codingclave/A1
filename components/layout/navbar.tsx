"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Phone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop",    label: "Shop" },
  { href: "/deals",   label: "Deals" },
  { href: "/pallets", label: "Pallets" },
  { href: "/about",   label: "About" },
  { href: "/visit",   label: "Visit Us" },
  { href: "/contact", label: "Contact" },
];

interface NavbarProps {
  phone?: string;
}

export function Navbar({ phone }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[var(--navy-900)] shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Logo */}
        <div className="bg-white rounded px-2 py-0.5 flex items-center">
          <Logo size="sm" href="/" />
        </div>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "px-3 py-2 rounded text-sm font-medium transition-colors",
                pathname.startsWith(href)
                  ? "text-white bg-white/10"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="hidden lg:flex items-center gap-3">
          {phone && (
            <a
              href={`tel:${phone.replace(/\D/g, "")}`}
              className="flex items-center gap-1.5 text-sm text-white/80 hover:text-white transition-colors"
              aria-label={`Call us at ${phone}`}
            >
              <Phone size={14} aria-hidden />
              {phone}
            </a>
          )}
          <Button variant="primary" size="sm" asChild>
            <Link href="/shop">Shop Now</Link>
          </Button>
        </div>

        {/* Mobile menu toggle */}
        <button
          className="lg:hidden rounded p-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav
          id="mobile-menu"
          className="lg:hidden border-t border-white/10 bg-[var(--navy-900)] pb-4 px-4"
          aria-label="Mobile navigation"
        >
          <ul className="flex flex-col gap-1 pt-3">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "block rounded px-3 py-2.5 text-base font-medium transition-colors",
                    pathname.startsWith(href)
                      ? "text-white bg-white/10"
                      : "text-white/80 hover:text-white hover:bg-white/10"
                  )}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Button variant="primary" size="md" asChild className="w-full">
                <Link href="/shop" onClick={() => setOpen(false)}>
                  Shop Now
                </Link>
              </Button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

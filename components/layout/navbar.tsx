"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { Menu, X, Phone, Search } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/layout/search-bar";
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
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQ, setMobileQ] = useState("");
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mobileSearchOpen) mobileInputRef.current?.focus();
  }, [mobileSearchOpen]);

  function handleMobileSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = mobileQ.trim();
    if (!term) return;
    router.push(`/shop?q=${encodeURIComponent(term)}`);
    setMobileSearchOpen(false);
    setMobileQ("");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 bg-[var(--navy-900)] shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Logo */}
        <div className="bg-white rounded px-2 py-0.5 flex items-center shrink-0">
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

        {/* Desktop: search + phone + CTA */}
        <div className="hidden lg:flex items-center gap-2">
          <SearchBar />
          {phone && (
            <a
              href={`tel:${phone.replace(/\D/g, "")}`}
              className="flex items-center gap-1.5 text-sm text-white/80 hover:text-white transition-colors px-1"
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

        {/* Mobile: search icon + menu toggle */}
        <div className="lg:hidden flex items-center gap-1">
          <button
            className="rounded p-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            onClick={() => { setMobileSearchOpen(!mobileSearchOpen); setMenuOpen(false); }}
            aria-label={mobileSearchOpen ? "Close search" : "Search products"}
          >
            {mobileSearchOpen ? <X size={20} aria-hidden /> : <Search size={20} aria-hidden />}
          </button>
          <button
            className="rounded p-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            onClick={() => { setMenuOpen(!menuOpen); setMobileSearchOpen(false); }}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile search row */}
      {mobileSearchOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[var(--navy-900)] px-4 py-3">
          <form onSubmit={handleMobileSearch} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none"
                aria-hidden
              />
              <input
                ref={mobileInputRef}
                value={mobileQ}
                onChange={(e) => setMobileQ(e.target.value)}
                placeholder="Search products…"
                className="w-full rounded-lg bg-white/10 border border-white/20 pl-9 pr-3 py-2.5 text-sm text-white placeholder-white/50 outline-none focus:bg-white/15 focus:border-white/40"
                autoComplete="off"
              />
            </div>
            <Button type="submit" variant="primary" size="sm">
              Search
            </Button>
          </form>
        </div>
      )}

      {/* Mobile nav menu */}
      {menuOpen && (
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
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Button variant="primary" size="md" asChild className="w-full">
                <Link href="/shop" onClick={() => setMenuOpen(false)}>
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

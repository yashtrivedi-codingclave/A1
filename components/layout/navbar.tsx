"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Menu, X, Phone, Search, Loader2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LinkPendingSpinner } from "@/components/ui/link-pending-spinner";
import { triggerNavigationProgress } from "@/components/layout/navigation-progress";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop",    label: "Shop" },
  { href: "/deals",   label: "Deals" },
  { href: "/wishlist", label: "Saved" },
  { href: "/pallets", label: "Pallets" },
  { href: "/about",   label: "About" },
  { href: "/visit",   label: "Visit Us" },
  { href: "/contact", label: "Contact" },
];

interface NavbarProps {
  phone?: string;
  logoSrc?: string | null;
}

export function Navbar({ phone, logoSrc }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const [mobileQ, setMobileQ] = useState("");
  const [isSearching, startSearch] = useTransition();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    triggerNavigationProgress();
    startSearch(() => {
      router.push(`/shop?q=${encodeURIComponent(term)}`);
    });
    setQ("");
  }

  function handleMobileSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = mobileQ.trim();
    if (!term) return;
    triggerNavigationProgress();
    startSearch(() => {
      router.push(`/shop?q=${encodeURIComponent(term)}`);
    });
    setMobileQ("");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 bg-[var(--navy-900)] shadow-[0_2px_8px_rgba(0,0,0,0.3)] overflow-hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 sm:px-6 py-2">

        {/* Logo */}
        <div className="bg-white rounded px-2 py-0.5 flex items-center shrink-0">
          <Logo size="sm" href="/" src={logoSrc} />
        </div>

        {/* Desktop nav links */}
        <nav className="hidden lg:flex items-center gap-0.5 shrink-0" aria-label="Main navigation">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded text-sm font-medium transition-colors whitespace-nowrap",
                pathname.startsWith(href)
                  ? "text-white bg-white/10"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              )}
            >
              <span>{label}</span>
              <LinkPendingSpinner size={12} />
            </Link>
          ))}
        </nav>

        {/* Desktop search — always visible, grows to fill space */}
        <form
          onSubmit={handleSearch}
          className="hidden lg:flex flex-1 max-w-sm items-center"
        >
          <div className="relative w-full">
            {isSearching ? (
              <Loader2
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-white/70 animate-spin pointer-events-none"
                aria-hidden
              />
            ) : (
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none"
                aria-hidden
              />
            )}
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products…"
              className="w-full rounded-lg bg-white/10 border border-white/20 pl-9 pr-4 py-2 text-sm text-white placeholder-white/50 outline-none focus:bg-white/15 focus:border-white/50 transition"
              autoComplete="off"
              aria-label="Search products"
            />
          </div>
        </form>

        {/* Desktop right side */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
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
        </div>

        {/* Mobile hamburger */}
        <div className="lg:hidden ml-auto">
          <button
            className="rounded p-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <nav
          id="mobile-menu"
          className="lg:hidden border-t border-white/10 bg-[var(--navy-900)] pb-4 px-4"
          aria-label="Mobile navigation"
        >
          {/* Search field at top of mobile menu */}
          <form onSubmit={handleMobileSearch} className="pt-4 pb-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none"
                aria-hidden
              />
              <input
                value={mobileQ}
                onChange={(e) => setMobileQ(e.target.value)}
                placeholder="Search products…"
                className="w-full rounded-lg bg-white/10 border border-white/20 pl-9 pr-4 py-3 text-sm text-white placeholder-white/50 outline-none focus:bg-white/15 focus:border-white/50"
                autoComplete="off"
                aria-label="Search products"
              />
            </div>
          </form>

          <ul className="flex flex-col gap-1 pt-1">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center justify-between rounded px-3 py-2.5 text-base font-medium transition-colors",
                    pathname.startsWith(href)
                      ? "text-white bg-white/10"
                      : "text-white/80 hover:text-white hover:bg-white/10"
                  )}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{label}</span>
                  <LinkPendingSpinner size={14} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

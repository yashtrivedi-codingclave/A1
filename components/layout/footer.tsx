import Link from "next/link";
import { MapPin, Phone, Clock, Mail } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const SHOP_LINKS = [
  { href: "/shop",    label: "All Products" },
  { href: "/deals",   label: "Current Deals" },
  { href: "/pallets", label: "Pallet Sales" },
  { href: "/shop?category=clearance", label: "Clearance" },
];

const INFO_LINKS = [
  { href: "/about",    label: "About Us" },
  { href: "/visit",    label: "Visit Us" },
  { href: "/faq",      label: "FAQ" },
  { href: "/contact",  label: "Contact" },
];

const POLICY_LINKS = [
  { href: "/policies/privacy",      label: "Privacy Policy" },
  { href: "/policies/terms",        label: "Terms of Service" },
  { href: "/policies/store-policy", label: "Store Policy" },
];

interface FooterProps {
  phone?: string;
  email?: string;
  address?: string;
  hours?: string;
}

export function Footer({ phone, email, address, hours }: FooterProps) {
  return (
    <footer className="bg-[var(--navy-900)] text-white/80">
      {/* Main footer */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="flex flex-col gap-4">
            <div className="inline-block bg-white rounded-md px-2 py-1 self-start">
              <Logo size="sm" href="/" />
            </div>
            <p className="text-sm leading-relaxed">
              Big savings on household goods, electronics, and more.
              Say no to retail prices.
            </p>
            {/* Contact snippets */}
            <ul className="flex flex-col gap-2 text-sm">
              {address && (
                <li className="flex items-start gap-2">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                  <span>{address}</span>
                </li>
              )}
              {phone && (
                <li className="flex items-center gap-2">
                  <Phone size={14} className="shrink-0 text-[var(--accent)]" aria-hidden />
                  <a href={`tel:${phone.replace(/\D/g, "")}`} className="hover:text-white transition-colors">
                    {phone}
                  </a>
                </li>
              )}
              {email && (
                <li className="flex items-center gap-2">
                  <Mail size={14} className="shrink-0 text-[var(--accent)]" aria-hidden />
                  <a href={`mailto:${email}`} className="hover:text-white transition-colors">
                    {email}
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Shop */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-white">Shop</h3>
            <ul className="flex flex-col gap-2.5">
              {SHOP_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Info */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-white">Info</h3>
            <ul className="flex flex-col gap-2.5">
              {INFO_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Hours */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-white">Store Hours</h3>
            {hours ? (
              <p className="text-sm leading-relaxed whitespace-pre-line">{hours}</p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                <li className="flex justify-between gap-4">
                  <span className="text-white/60">Monday</span>
                  <span>Closed</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-white/60">Tue–Fri</span>
                  <span>10:00 AM – 6:00 PM</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-white/60">Saturday</span>
                  <span>11:00 AM – 7:00 PM</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-white/60">Sunday</span>
                  <span>11:00 AM – 5:00 PM</span>
                </li>
              </ul>
            )}
            <div className="mt-4 flex items-center gap-1.5 text-xs text-white/50">
              <Clock size={12} aria-hidden />
              <span>Hours subject to change on holidays</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment methods */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/40">We Accept</p>
          <div className="flex flex-wrap items-center gap-2">
            {["Visa", "Mastercard", "Discover", "Amex", "Apple Pay", "Google Pay"].map((m) => (
              <span key={m} className="rounded border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/70">
                {m}
              </span>
            ))}
            <span className="mx-1 text-white/20">·</span>
            <span className="text-xs text-white/30 italic">Coming soon:</span>
            {["Klarna", "Cash App", "Venmo", "Crypto"].map((m) => (
              <span key={m} className="rounded border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-white/30">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-white/40">
              © {new Date().getFullYear()} A1 Liquidation &amp; Bargain Outlet. All rights reserved.
            </p>
            <p className="text-xs text-white/30">
              No returns or exchanges · Exchanges on manager approval only · All sales final
            </p>
          </div>
          <nav aria-label="Legal links">
            <ul className="flex flex-wrap gap-4">
              {POLICY_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-xs text-white/40 hover:text-white/70 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

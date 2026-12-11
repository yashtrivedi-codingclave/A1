import Link from "next/link";
import { MapPin, Phone, Clock, Mail, CreditCard } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Facebook, Instagram, Youtube } from "lucide-react";

function TikTokIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.19 8.19 0 0 0 4.79 1.53V6.77a4.85 4.85 0 0 1-1.02-.08Z"/>
    </svg>
  );
}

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

interface SocialLinks {
  facebook?:  string;
  instagram?: string;
  youtube?:   string;
  tiktok?:    string;
}

interface FooterProps {
  phone?: string;
  email?: string;
  address?: string;
  hours?: string;
  social?: SocialLinks;
}

export function Footer({ phone, email, address, hours, social }: FooterProps) {
  const hasSocial = social && Object.values(social).some(Boolean);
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
            {/* Social icons */}
            {hasSocial && (
              <div className="flex items-center gap-3 mt-1" aria-label="Social media">
                {social!.facebook && (
                  <a href={social!.facebook} target="_blank" rel="noopener noreferrer"
                    className="text-white/50 hover:text-white transition-colors" aria-label="Facebook">
                    <Facebook size={18} />
                  </a>
                )}
                {social!.instagram && (
                  <a href={social!.instagram} target="_blank" rel="noopener noreferrer"
                    className="text-white/50 hover:text-white transition-colors" aria-label="Instagram">
                    <Instagram size={18} />
                  </a>
                )}
                {social!.youtube && (
                  <a href={social!.youtube} target="_blank" rel="noopener noreferrer"
                    className="text-white/50 hover:text-white transition-colors" aria-label="YouTube">
                    <Youtube size={18} />
                  </a>
                )}
                {social!.tiktok && (
                  <a href={social!.tiktok} target="_blank" rel="noopener noreferrer"
                    className="text-white/50 hover:text-white transition-colors" aria-label="TikTok">
                    <TikTokIcon size={18} />
                  </a>
                )}
              </div>
            )}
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

      {/* Payment note */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
          <p className="flex items-center gap-1.5 text-xs text-white/40"><CreditCard size={12} aria-hidden /> All payments are accepted in-store only — cash, card, and more.</p>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 pt-4 pb-24 lg:pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-white/40">
              © A1 Liquidation &amp; Bargain Outlet. All rights reserved.
            </p>
            <p className="text-xs text-white/30">
              No returns or exchanges · Exchanges on manager approval only · All sales final
            </p>
            <p className="text-xs text-white/40">
              Website by{" "}
              <a
                href="https://www.codivrasolutions.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-white/60 underline decoration-white/20 underline-offset-2 transition-colors hover:text-white hover:decoration-white/60"
                aria-label="Codivra Solutions, website developer (opens in a new tab)"
              >
                Codivra Solutions
              </a>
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

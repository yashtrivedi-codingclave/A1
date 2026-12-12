import type { ReactNode } from "react";
import Link from "next/link";
import { MapPin, Phone, Clock, Mail, CreditCard } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { CookieSettingsButton } from "@/components/legal/cookie-settings-button";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";

function FacebookIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 8.5V6.8c0-.7.5-1.3 1.2-1.3H17V3h-2.3C12.6 3 11 4.6 11 6.7v1.8H9v2.7h2V21h3v-9.8h2.3l.4-2.7H14Z" />
    </svg>
  );
}

function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function YoutubeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.5 7.2a3 3 0 0 0-2.1-2.1C18.7 4.6 12 4.6 12 4.6s-6.7 0-8.4.5A3 3 0 0 0 1.5 7.2 31 31 0 0 0 1 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.7.5 8.4.5 8.4.5s6.7 0 8.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23 12a31 31 0 0 0-.5-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z" />
    </svg>
  );
}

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
  { href: "/policies/terms",        label: "Terms & Conditions" },
  { href: "/policies/refund-cancellation", label: "Refund & Cancellation" },
  { href: "/policies/cookies",      label: "Cookie Policy" },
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
  logoSrc?: string | null;
  social?: SocialLinks;
}

function socialHref(value?: string) {
  const url = value?.trim();
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function SocialIcon({
  href,
  label,
  children,
}: {
  href?: string;
  label: string;
  children: ReactNode;
}) {
  const className = "text-white/50 hover:text-white transition-colors";
  if (!href) {
    return (
      <span className={className} aria-label={label} title={label}>
        {children}
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={label}
    >
      {children}
    </a>
  );
}

export function Footer({ phone, email, address, hours, logoSrc, social }: FooterProps) {
  return (
    <footer className="bg-[var(--navy-900)] text-white/80">
      {/* Newsletter */}
      <section aria-labelledby="newsletter-heading" className="border-b border-white/10">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-12">
          <div>
            <h2 id="newsletter-heading" className="font-display text-xl font-black text-white sm:text-2xl">
              Get deals before they&apos;re gone
            </h2>
            <p className="mt-1 text-sm text-white/60">
              Join our newsletter for new pallet drops, clearance markdowns and in-store specials.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </section>

      {/* Main footer */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="flex flex-col gap-4">
            <div className="inline-block bg-white rounded-md px-2 py-1 self-start">
              <Logo size="sm" href="/" src={logoSrc} />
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
            {/* Social icons — URLs come from Admin → Settings */}
            <div className="flex items-center gap-3 mt-1" aria-label="Social media">
              <SocialIcon href={socialHref(social?.facebook)} label="Facebook">
                <FacebookIcon size={18} />
              </SocialIcon>
              <SocialIcon href={socialHref(social?.instagram)} label="Instagram">
                <InstagramIcon size={18} />
              </SocialIcon>
              <SocialIcon href={socialHref(social?.youtube)} label="YouTube">
                <YoutubeIcon size={18} />
              </SocialIcon>
              <SocialIcon href={socialHref(social?.tiktok)} label="TikTok">
                <TikTokIcon size={18} />
              </SocialIcon>
            </div>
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
              No Returns.Exchange on Manager Approval Only · All sales final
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
              <li>
                <CookieSettingsButton className="text-xs text-white/40 hover:text-white/70 transition-colors" />
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

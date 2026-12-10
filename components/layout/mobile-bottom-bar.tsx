"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Tag, MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/",       label: "Home",  Icon: Home },
  { href: "/shop",   label: "Shop",  Icon: ShoppingBag },
  { href: "/deals",  label: "Deals", Icon: Tag },
  { href: "/visit",  label: "Visit", Icon: MapPin },
];

interface MobileBottomBarProps {
  phone?: string;
}

export function MobileBottomBar({ phone }: MobileBottomBarProps) {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[var(--navy-900)] border-t border-white/10 pb-safe"
      aria-label="Mobile quick navigation"
    >
      <ul className="flex">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 px-1 text-[10px] font-medium transition-colors",
                  active ? "text-white" : "text-white/50 hover:text-white/80"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon
                  size={20}
                  aria-hidden
                  strokeWidth={active ? 2.5 : 1.5}
                />
                {label}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <a
            href="https://maps.google.com/?q=2807+Lower+Wetumpka+Rd,+Montgomery,+AL+36110"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 py-2 px-1 text-[10px] font-medium text-white/50 hover:text-white/80 transition-colors"
            aria-label="Open in Google Maps"
          >
            <MapPin size={20} aria-hidden strokeWidth={1.5} />
            Maps
          </a>
        </li>
        {phone && (
          <li className="flex-1">
            <a
              href={`tel:${phone.replace(/\D/g, "")}`}
              className="flex flex-col items-center gap-1 py-2 px-1 text-[10px] font-medium text-white/50 hover:text-white/80 transition-colors"
              aria-label={`Call ${phone}`}
            >
              <Phone size={20} aria-hidden strokeWidth={1.5} />
              Call
            </a>
          </li>
        )}
      </ul>
    </nav>
  );
}

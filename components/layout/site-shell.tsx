import { prisma } from "@/lib/prisma";
import { AnnouncementBar } from "./announcement-bar";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { MobileBottomBar } from "./mobile-bottom-bar";
import { safeJson } from "@/lib/utils";
import { MapPin } from "lucide-react";

/** Fetches site settings and renders the full Announcement → Navbar → {children} → Footer → MobileBar shell. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  // Fetch settings in one query
  const rows = await prisma.setting
    .findMany({
      where: {
        key: {
          in: ["phone", "address", "email", "announcementBar", "logoUrl"],
        },
      },
    })
    .catch(() => []);

  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const bar = safeJson<{ text: string; link?: string; active: boolean }>(
    s.announcementBar ?? "{}",
    { text: "", active: false }
  );

  return (
    <>
      {bar.active && bar.text && (
        <AnnouncementBar text={bar.text} link={bar.link} />
      )}
      <Navbar phone={s.phone} logoSrc={s.logoUrl} />
      <main id="main-content" tabIndex={-1} className="flex flex-col flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      <Footer
        phone={s.phone}
        email={s.email}
        address={s.address}
      />
      <MobileBottomBar phone={s.phone} />

      {/* Floating Google Maps button */}
      <a
        href="https://maps.google.com/?q=2807+Lower+Wetumpka+Rd,+Montgomery,+AL+36110"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Get directions on Google Maps"
        className="fixed bottom-20 right-4 z-50 lg:bottom-6 flex items-center gap-2 rounded-full bg-[var(--red-600)] px-4 py-3 text-sm font-bold text-white shadow-lg hover:bg-[var(--red-700)] transition-colors"
      >
        <MapPin size={16} aria-hidden />
        <span className="hidden sm:inline">Get Directions</span>
      </a>
    </>
  );
}

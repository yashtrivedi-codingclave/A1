import { prisma } from "@/lib/prisma";
import { AnnouncementBar } from "./announcement-bar";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { MobileBottomBar } from "./mobile-bottom-bar";
import { MapsButton } from "./maps-button";
import { safeJson } from "@/lib/utils";

/** Fetches site settings and renders the full Announcement → Navbar → {children} → Footer → MobileBar shell. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  // Fetch settings in one query
  const rows = await prisma.setting
    .findMany({
      where: {
        key: {
          in: ["phone", "address", "email", "announcementBar", "logoUrl",
               "socialFacebook", "socialInstagram", "socialYouTube", "socialTikTok"],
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
        logoSrc={s.logoUrl}
        social={{
          facebook:  s.socialFacebook  || undefined,
          instagram: s.socialInstagram || undefined,
          youtube:   s.socialYouTube   || undefined,
          tiktok:    s.socialTikTok    || undefined,
        }}
      />
      <MobileBottomBar phone={s.phone} />
      <MapsButton />
    </>
  );
}

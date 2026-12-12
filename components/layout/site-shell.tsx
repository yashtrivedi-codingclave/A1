import { Suspense } from "react";
import { getCachedBusinessHours, getCachedSiteShellSettings } from "@/lib/cached";
import { JsonLd } from "@/components/seo/json-ld";
import { storeJsonLd, websiteJsonLd } from "@/lib/seo";
import { storefrontImages } from "@/lib/storefront-images";
import { AnnouncementBar } from "./announcement-bar";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { MobileBottomBar } from "./mobile-bottom-bar";
import { MapsButton } from "./maps-button";
import { CookieConsent } from "@/components/legal/cookie-consent";
import { safeJson } from "@/lib/utils";

/** Fetches cached site settings and renders the full Announcement → Navbar → {children} → Footer → MobileBar shell. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [s, hours] = await Promise.all([getCachedSiteShellSettings(), getCachedBusinessHours()]);
  const bar = safeJson<{ text: string; link?: string; active: boolean }>(
    s.announcementBar ?? "{}",
    { text: "", active: false }
  );

  return (
    <>
      <JsonLd
        data={[
          storeJsonLd({
            phone: s.phone,
            email: s.email,
            logo: s.logoUrl || storefrontImages.logo,
            image: storefrontImages.social,
            hours,
            sameAs: [s.socialFacebook, s.socialInstagram, s.socialYouTube, s.socialTikTok],
          }),
          websiteJsonLd(),
        ]}
      />
      {bar.active && bar.text && (
        <AnnouncementBar text={bar.text} link={bar.link} />
      )}
      <Suspense
        fallback={
          <header className="sticky top-0 z-40 h-14 bg-[var(--navy-900)] shadow-[0_2px_8px_rgba(0,0,0,0.3)]" />
        }
      >
        <Navbar phone={s.phone} logoSrc={s.logoUrl} />
      </Suspense>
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
      <Suspense fallback={null}>
        <MobileBottomBar phone={s.phone} />
      </Suspense>
      <MapsButton />
      <CookieConsent />
    </>
  );
}

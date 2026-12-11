import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import "./globals.css";
import { ThemeInjector } from "@/components/theme-injector";
import { GoogleAnalytics, GoogleTagManager, MetaPixel } from "@/components/analytics";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { StoreProvider } from "@/components/providers/store-provider";
import { prisma } from "@/lib/prisma";
import {
  cloudinaryFaviconUrl,
  resolveBrandFavicon,
  storefrontImages,
} from "@/lib/storefront-images";

function validAnalyticsId(value: string | undefined, pattern: RegExp) {
  const id = value?.trim();
  return id && pattern.test(id) && !/x{5,}/i.test(id) ? id : undefined;
}

const GA_ID = validAnalyticsId(process.env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]{6,}$/i);
const GTM_ID = validAnalyticsId(process.env.NEXT_PUBLIC_GTM_ID, /^GTM-[A-Z0-9]{6,}$/i);
const META_PIXEL_ID = validAnalyticsId(process.env.NEXT_PUBLIC_META_PIXEL_ID, /^\d{5,20}$/);

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["700", "900"],
  preload: true,
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "600", "700"],
  preload: true,
});

const getBrandIcons = unstable_cache(
  () =>
    prisma.setting
      .findMany({ where: { key: { in: ["faviconUrl", "logoUrl"] } } })
      .catch(() => []),
  ["favicon"],
  { revalidate: 3600, tags: ["favicon"] }
);

export async function generateMetadata(): Promise<Metadata> {
  const rows = await getBrandIcons();
  const settings = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const source = resolveBrandFavicon(settings.logoUrl, settings.faviconUrl);
  const icon = cloudinaryFaviconUrl(source, 64);
  const apple = cloudinaryFaviconUrl(source, 180);

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
    ),
    title: {
      default: "A1 Liquidation & Bargain Outlet | Montgomery, AL",
      template: "%s | A1 Liquidation & Bargain Outlet",
    },
    description:
      "Shop More. Spend Less. Save Plenty. Your local destination for big savings on household goods, electronics and more in Montgomery, AL.",
    keywords: [
      "liquidation store Montgomery AL",
      "bargain outlet Alabama",
      "discount shopping Montgomery",
      "pallet sales Alabama",
      "clearance store Prattville",
      "A1 Liquidation",
    ],
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "A1 Liquidation & Bargain Outlet",
      title: "A1 Liquidation & Bargain Outlet | Shop More. Spend Less.",
      description:
        "Big savings on everyday essentials, electronics & more in Montgomery, AL.",
      images: [{ url: storefrontImages.social, width: 1200, height: 630, alt: "A1 Liquidation & Bargain Outlet" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "A1 Liquidation & Bargain Outlet",
      description: "Say No To Retail Prices. Shop smart. Save more.",
      images: [storefrontImages.social],
    },
    robots: { index: true, follow: true },
    icons: {
      icon: [
        { url: icon, type: "image/png", sizes: "64x64" },
        { url: cloudinaryFaviconUrl(source, 32), type: "image/png", sizes: "32x32" },
      ],
      shortcut: icon,
      apple: { url: apple, type: "image/png", sizes: "180x180" },
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <head>
        {/* Warm up Cloudinary CDN connection before images load */}
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className="flex min-h-svh flex-col bg-[var(--background)] text-[var(--foreground)] antialiased">
        <Suspense fallback={null}><ThemeInjector /></Suspense>
        {GA_ID  && <Suspense fallback={null}><GoogleAnalytics gaId={GA_ID} /></Suspense>}
        {GTM_ID && <Suspense fallback={null}><GoogleTagManager gtmId={GTM_ID} /></Suspense>}
        {META_PIXEL_ID && <Suspense fallback={null}><MetaPixel pixelId={META_PIXEL_ID} /></Suspense>}
        <Suspense fallback={null}><ScrollToTop /></Suspense>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}

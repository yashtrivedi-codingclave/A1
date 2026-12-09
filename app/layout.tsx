import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { ThemeInjector } from "@/components/theme-injector";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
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
  },
  twitter: {
    card: "summary_large_image",
    title: "A1 Liquidation & Bargain Outlet",
    description: "Say No To Retail Prices. Shop smart. Save more.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body className="flex min-h-svh flex-col bg-[var(--background)] text-[var(--foreground)] antialiased">
        <Suspense fallback={null}><ThemeInjector /></Suspense>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}

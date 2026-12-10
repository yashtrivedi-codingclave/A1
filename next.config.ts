import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control",    value: "on" },
  { key: "X-Frame-Options",           value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options",    value: "nosniff" },
  { key: "Referrer-Policy",           value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy",        value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const staticAssetHeaders = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,

  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Long-lived cache for Next.js static chunks and media
      { source: "/_next/static/(.*)", headers: staticAssetHeaders },
      { source: "/fonts/(.*)",         headers: staticAssetHeaders },
      { source: "/images/(.*)",        headers: staticAssetHeaders },
    ];
  },

  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,

  experimental: {
    instantInsights: { validationLevel: "manual-warning" },
    // Tree-shake large icon/component libraries — eliminates unused exports
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-accordion",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-select",
      "@radix-ui/react-tabs",
      "@radix-ui/react-toast",
      "@radix-ui/react-tooltip",
    ],
  },

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
    // Serve modern WebP/AVIF automatically
    formats: ["image/avif", "image/webp"],
    // Cache optimised images for 7 days on the CDN edge
    minimumCacheTTL: 604800,
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

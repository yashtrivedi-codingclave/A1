import { getCachedBusinessHours, getCachedCategories, getCachedSiteShellSettings } from "@/lib/cached";
import { buildLlmsTxt } from "@/lib/llms";

export async function GET() {
  const [settings, hours, categories] = await Promise.all([
    getCachedSiteShellSettings(),
    getCachedBusinessHours(),
    getCachedCategories(),
  ]);

  const body = buildLlmsTxt({
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    hours,
    categories,
    sameAs: [settings.socialFacebook, settings.socialInstagram, settings.socialYouTube, settings.socialTikTok],
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

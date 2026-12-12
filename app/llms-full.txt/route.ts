import { getCachedBusinessHours, getCachedCategories, getCachedFaqs, getCachedSiteShellSettings } from "@/lib/cached";
import { buildLlmsFullTxt } from "@/lib/llms";

export async function GET() {
  const [settings, hours, categories, faqs] = await Promise.all([
    getCachedSiteShellSettings(),
    getCachedBusinessHours(),
    getCachedCategories(),
    getCachedFaqs(),
  ]);

  const body = buildLlmsFullTxt({
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    hours,
    categories,
    faqs,
    sameAs: [settings.socialFacebook, settings.socialInstagram, settings.socialYouTube, settings.socialTikTok],
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

import { z } from "zod";
import { isCloudinaryImageUrl } from "./storefront-images";

export const HOME_HERO_KEY = "home.hero.slides";
export const MAX_HERO_SLIDES = 30;
export const HERO_DESKTOP_RATIO = "aspect-[17/4]";
export const HERO_MOBILE_RATIO = "aspect-[4/5]";
const imageUrl = z.string().max(700).refine(isCloudinaryImageUrl);
export const heroSlidesSchema = z.array(z.object({
  id: z.string().min(1).max(80),
  desktop: imageUrl,
  mobile: imageUrl.optional(),
  alt: z.string().trim().min(1).max(160),
  headline: z.string().trim().min(1).max(55).optional(),
})).max(MAX_HERO_SLIDES).refine((slides) => new Set(slides.map((slide) => slide.id)).size === slides.length);

export type HeroSlide = z.infer<typeof heroSlidesSchema>[number];

export function parseHeroSlides(value?: string): HeroSlide[] | null {
  if (value === undefined) return [];
  try {
    const result = heroSlidesSchema.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

import { getCachedSetting } from "@/lib/cached";
import { HOME_HERO_KEY, parseHeroSlides } from "@/lib/home-hero";
import { HeroEditor } from "./hero-editor";

export const instant = false;

export default async function AdminHeroPage() {
  const setting = await getCachedSetting(HOME_HERO_KEY);
  return <HeroEditor initialSlides={parseHeroSlides(setting?.value) ?? []} />;
}

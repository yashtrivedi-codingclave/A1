import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { generateThemeCSS, type ThemeConfig } from "@/lib/theme";

const getThemeSetting = unstable_cache(
  () => prisma.setting.findUnique({ where: { key: "theme.config" } }).catch(() => null),
  ["theme-config"],
  { revalidate: 3600, tags: ["theme-config"] }
);

export async function ThemeInjector() {
  const setting = await getThemeSetting();

  if (!setting) return null;

  let config: ThemeConfig;
  try {
    config = JSON.parse(setting.value) as ThemeConfig;
  } catch {
    return null;
  }

  const css = generateThemeCSS(config);
  if (!css) return null;

  return <style dangerouslySetInnerHTML={{ __html: `:root{${css}}` }} />;
}

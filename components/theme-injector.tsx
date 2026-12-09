import { prisma } from "@/lib/prisma";
import { generateThemeCSS, type ThemeConfig } from "@/lib/theme";

export async function ThemeInjector() {
  const setting = await prisma.setting
    .findUnique({ where: { key: "theme.config" } })
    .catch(() => null);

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

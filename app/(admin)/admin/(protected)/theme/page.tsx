import { prisma } from "@/lib/prisma";
import { ThemeManager } from "./theme-manager";
import type { ThemeConfig, CustomTheme } from "@/lib/theme";

export const instant = false;

export default async function AdminThemePage() {
  const [configSetting, librarySetting] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "theme.config" } }).catch(() => null),
    prisma.setting.findUnique({ where: { key: "theme.library" } }).catch(() => null),
  ]);

  let activeConfig: ThemeConfig = { preset: "classic" };
  let library: CustomTheme[] = [];

  if (configSetting) {
    try {
      const parsed = JSON.parse(configSetting.value) as unknown;
      if (parsed && typeof parsed === "object" && "preset" in parsed) {
        activeConfig = parsed as ThemeConfig;
      }
    } catch {}
  }
  if (librarySetting) {
    try {
      const parsed = JSON.parse(librarySetting.value) as unknown;
      if (Array.isArray(parsed)) {
        library = parsed as CustomTheme[];
      }
    } catch {}
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Theme & Appearance</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Choose a preset or create your own colour theme. Changes apply to the public site instantly.
        </p>
      </div>
      <ThemeManager activeConfig={activeConfig} library={library} />
    </div>
  );
}

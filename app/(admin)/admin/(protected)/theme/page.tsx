import { prisma } from "@/lib/prisma";
import { ThemeEditor } from "./theme-editor";
import type { ThemeConfig } from "@/lib/theme";

export const instant = false;

export default async function AdminThemePage() {
  const setting = await prisma.setting
    .findUnique({ where: { key: "theme.config" } })
    .catch(() => null);

  let config: ThemeConfig = { preset: "classic" };
  if (setting) {
    try { config = JSON.parse(setting.value) as ThemeConfig; } catch {}
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Theme & Appearance</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Choose a colour theme for your store. Changes apply to the public site instantly.
        </p>
      </div>
      <ThemeEditor initialConfig={config} />
    </div>
  );
}

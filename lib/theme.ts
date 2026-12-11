export interface ThemeConfig {
  preset: "classic" | "forest" | "royal" | "night" | "crimson" | "custom";
  primaryColor?: string;
  accentColor?: string;
  bgColor?: string;
  heroBg?: string;
  customId?: string; // tracks which saved custom theme is currently active
}

export interface CustomTheme {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  bgColor: string;
  heroBg?: string;
  createdAt: string;
}

export interface PresetDef {
  label: string;
  desc: string;
  swatch1: string;
  swatch2: string;
  defaultHeroBg: string;
  vars: Record<string, string> | null;
}

export const CLASSIC_DEFAULT_HERO_BG = "#060e22";

export const PRESETS: Record<string, PresetDef> = {
  classic: {
    label: "Classic",
    desc: "Navy & Red",
    swatch1: "#0B1B3F",
    swatch2: "#B80F1A",
    defaultHeroBg: "#060e22",
    vars: null,
  },
  forest: {
    label: "Forest",
    desc: "Green & Amber",
    swatch1: "#14532d",
    swatch2: "#d97706",
    defaultHeroBg: "#052e16",
    vars: {
      "--navy-50": "#f0fdf4", "--navy-100": "#dcfce7", "--navy-200": "#bbf7d0",
      "--navy-300": "#86efac", "--navy-400": "#4ade80", "--navy-500": "#22c55e",
      "--navy-600": "#16a34a", "--navy-700": "#15803d", "--navy-800": "#166534",
      "--navy-900": "#14532d", "--navy-950": "#052e16",
      "--red-600": "#d97706", "--accent": "#d97706", "--ring": "#d97706", "--price-a1": "#d97706",
    },
  },
  royal: {
    label: "Royal",
    desc: "Indigo & Gold",
    swatch1: "#1e1b4b",
    swatch2: "#b45309",
    defaultHeroBg: "#0e0a2f",
    vars: {
      "--navy-50": "#eef2ff", "--navy-100": "#e0e7ff", "--navy-200": "#c7d2fe",
      "--navy-300": "#a5b4fc", "--navy-400": "#818cf8", "--navy-500": "#6366f1",
      "--navy-600": "#4f46e5", "--navy-700": "#4338ca", "--navy-800": "#3730a3",
      "--navy-900": "#1e1b4b", "--navy-950": "#0e0a2f",
      "--red-600": "#b45309", "--accent": "#b45309", "--ring": "#b45309", "--price-a1": "#b45309",
    },
  },
  night: {
    label: "Night",
    desc: "Slate & Cyan",
    swatch1: "#0f172a",
    swatch2: "#0891b2",
    defaultHeroBg: "#020617",
    vars: {
      "--navy-50": "#f8fafc", "--navy-100": "#f1f5f9", "--navy-200": "#e2e8f0",
      "--navy-300": "#cbd5e1", "--navy-400": "#94a3b8", "--navy-500": "#64748b",
      "--navy-600": "#475569", "--navy-700": "#334155", "--navy-800": "#1e293b",
      "--navy-900": "#0f172a", "--navy-950": "#020617",
      "--red-600": "#0891b2", "--accent": "#0891b2", "--ring": "#0891b2", "--price-a1": "#0891b2",
    },
  },
  crimson: {
    label: "Crimson",
    desc: "Stone & Deep Red",
    swatch1: "#1c1917",
    swatch2: "#991b1b",
    defaultHeroBg: "#0c0a09",
    vars: {
      "--navy-50": "#fafaf9", "--navy-100": "#f5f5f4", "--navy-200": "#e7e5e4",
      "--navy-300": "#d6d3d1", "--navy-400": "#a8a29e", "--navy-500": "#78716c",
      "--navy-600": "#57534e", "--navy-700": "#44403c", "--navy-800": "#292524",
      "--navy-900": "#1c1917", "--navy-950": "#0c0a09",
      "--red-600": "#991b1b", "--accent": "#991b1b", "--ring": "#991b1b", "--price-a1": "#991b1b",
    },
  },
};

export const PRESET_ORDER = ["classic", "forest", "royal", "night", "crimson"] as const;

const isHex = (v: string | undefined): v is string =>
  typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

export function getDefaultHeroBg(config: Pick<ThemeConfig, "preset" | "primaryColor">): string {
  if (config.preset === "custom") {
    return isHex(config.primaryColor) ? config.primaryColor : "#0b1b3f";
  }
  return PRESETS[config.preset]?.defaultHeroBg ?? CLASSIC_DEFAULT_HERO_BG;
}

export function getEffectiveHeroBg(config: ThemeConfig): string {
  if (isHex(config.heroBg)) return config.heroBg;
  return getDefaultHeroBg(config);
}

export function generateThemeCSS(config: ThemeConfig): string {
  const customHero = isHex(config.heroBg) ? config.heroBg : undefined;

  if (config.preset === "classic") {
    return customHero ? `--hero-bg:${customHero}` : "";
  }

  if (config.preset === "custom") {
    const p = isHex(config.primaryColor) ? config.primaryColor : "#0b1b3f";
    const a = isHex(config.accentColor) ? config.accentColor : "#c1121f";
    const bg = isHex(config.bgColor) ? config.bgColor : undefined;
    const hero = customHero ?? p;
    const parts = [
      `--navy-950:${hero}`, `--hero-bg:${hero}`,
      `--navy-900:${p}`, `--navy-800:${p}`, `--navy-700:${p}`,
      `--primary:${p}`, `--red-600:${a}`, `--accent:${a}`,
      `--ring:${a}`, `--price-a1:${a}`,
    ];
    if (bg && bg.toLowerCase() !== "#ffffff") parts.push(`--background:${bg}`);
    return parts.join(";");
  }

  const preset = PRESETS[config.preset];
  if (!preset?.vars) return customHero ? `--hero-bg:${customHero}` : "";
  const vars: Record<string, string> = {
    ...preset.vars,
    "--hero-bg": customHero ?? preset.defaultHeroBg,
  };
  return Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(";");
}

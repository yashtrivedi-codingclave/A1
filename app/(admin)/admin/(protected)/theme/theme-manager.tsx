"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Trash2, Plus, X, Palette, Loader2, RotateCcw } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useSaveAdminSettingsMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  PRESETS,
  PRESET_ORDER,
  getDefaultHeroBg,
  getEffectiveHeroBg,
  type ThemeConfig,
  type CustomTheme,
} from "@/lib/theme";

interface Props {
  activeConfig: ThemeConfig;
  library: CustomTheme[];
}

function LivePreview({
  primary,
  accent,
  bg,
  heroBg,
}: {
  primary: string;
  accent: string;
  bg: string;
  heroBg: string;
}) {
  return (
    <div
      className="rounded-xl border border-[var(--border)] overflow-hidden shadow-sm"
      style={{ "--p": primary, "--a": accent, "--b": bg, "--h": heroBg } as React.CSSProperties}
    >
      {/* Navbar preview */}
      <div className="flex items-center gap-3 px-4 py-2.5" style={{ background: "var(--p)" }}>
        <span className="text-white font-black text-base tracking-tight">A1</span>
        <span className="text-white/60 text-xs">Liquidation</span>
        <div className="ml-auto flex gap-3 text-white/70 text-[11px]">
          <span>Shop</span><span>Deals</span><span>Visit</span>
        </div>
      </div>
      {/* Hero section preview */}
      <div className="px-5 py-5 text-white flex flex-col gap-2" style={{ background: "var(--h)" }}>
        <span className="w-fit rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white" style={{ background: "var(--a)" }}>
          Hero Section
        </span>
        <h3 className="font-bold text-lg text-white leading-tight">Say NO to Retail Prices.</h3>
        <p className="text-xs text-white/70">50% to 80% discounted inventory arrives every week.</p>
      </div>
      {/* Page body preview */}
      <div className="p-4 flex flex-col gap-3" style={{ background: "var(--b)" }}>
        <div className="flex items-center gap-3 flex-wrap">
          <button type="button" className="px-4 py-1.5 rounded-lg text-white text-xs font-semibold" style={{ background: "var(--a)" }}>
            Shop Now
          </button>
          <span className="text-lg font-black tabular-nums" style={{ color: "var(--a)" }}>$24.99</span>
          <span className="text-xs text-gray-400 line-through">$89.99</span>
        </div>
        <div className="flex gap-2">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded text-white" style={{ background: "var(--p)" }}>Deal of the Day</span>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded text-white" style={{ background: "var(--a)" }}>A1LB Price</span>
        </div>
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const safePickerValue = /^#[0-9a-f]{6}$/i.test(value) ? value : "#000000";
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-[var(--muted-foreground)]">{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safePickerValue}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-10 rounded-lg border border-[var(--border)] cursor-pointer p-0.5 bg-white shrink-0"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-sm w-32"
          maxLength={7}
          placeholder="#000000"
        />
      </div>
    </div>
  );
}

function createThemeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `theme-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ThemeManager({ activeConfig, library: initialLibrary }: Props) {
  const router = useRouter();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [active, setActive] = useState<ThemeConfig>(activeConfig);
  const [library, setLibrary] = useState<CustomTheme[]>(Array.isArray(initialLibrary) ? initialLibrary : []);
  const [heroInput, setHeroInput] = useState<string>(() => getEffectiveHeroBg(activeConfig));

  // create form state
  const [creating, setCreating] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPrimary, setFormPrimary] = useState("#0b1b3f");
  const [formAccent, setFormAccent] = useState("#c1121f");
  const [formHeroBg, setFormHeroBg] = useState("#060e22");
  const [formBg, setFormBg] = useState("#ffffff");
  const [formError, setFormError] = useState<string | null>(null);

  const [creatingAction, setCreatingAction] = useState<"apply" | "save" | null>(null);
  const [heroAction, setHeroAction] = useState<"save" | "reset" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [saveSettings, { isLoading: busy }] = useSaveAdminSettingsMutation();

  useEffect(() => {
    if (creating) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      nameInputRef.current?.focus();
    }
  }, [creating]);

  function showFlash(msg: string, type: "success" | "error" = "success") {
    setFlash(msg);
    if (type === "error") toast.error(msg);
    else toast.success(msg);
    setTimeout(() => setFlash(null), 2500);
  }

  async function postSettings(payload: Record<string, string>) {
    try {
      await saveSettings(payload).unwrap();
      return true;
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not save settings. Please try again.");
      setFormError(msg);
      showFlash(msg, "error");
      return false;
    }
  }

  async function applyPreset(key: string) {
    const config: ThemeConfig = { preset: key as ThemeConfig["preset"] };
    const ok = await postSettings({ "theme.config": JSON.stringify(config) });
    if (ok) {
      setActive(config);
      setHeroInput(getEffectiveHeroBg(config));
      showFlash("Theme applied!");
      router.refresh();
    }
  }

  async function applyCustom(theme: CustomTheme) {
    const config: ThemeConfig = {
      preset: "custom",
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
      bgColor: theme.bgColor,
      heroBg: theme.heroBg ?? theme.primaryColor,
      customId: theme.id,
    };
    const ok = await postSettings({ "theme.config": JSON.stringify(config) });
    if (ok) {
      setActive(config);
      setHeroInput(getEffectiveHeroBg(config));
      showFlash("Theme applied!");
      router.refresh();
    }
  }

  async function updateActiveHeroBg(nextHex: string | null) {
    if (nextHex !== null && !/^#[0-9a-f]{6}$/i.test(nextHex.trim())) {
      showFlash("Enter a valid 6-digit hex colour (e.g. #060e22).", "error");
      return;
    }

    setHeroAction(nextHex === null ? "reset" : "save");
    const cleanHex = nextHex ? nextHex.trim() : undefined;
    const nextConfig: ThemeConfig = { ...active };
    if (cleanHex) nextConfig.heroBg = cleanHex;
    else delete nextConfig.heroBg;

    const payload: Record<string, string> = {
      "theme.config": JSON.stringify(nextConfig),
    };

    // Keep the active custom theme entry in library synced if editing its hero background
    let updatedLibrary = library;
    if (active.preset === "custom" && active.customId) {
      updatedLibrary = library.map((t) =>
        t.id === active.customId ? { ...t, heroBg: cleanHex ?? t.primaryColor } : t,
      );
      payload["theme.library"] = JSON.stringify(updatedLibrary);
    }

    const ok = await postSettings(payload);
    if (ok) {
      setActive(nextConfig);
      setLibrary(updatedLibrary);
      setHeroInput(getEffectiveHeroBg(nextConfig));
      showFlash(nextHex === null ? "Hero background reset to theme default." : "Hero section background updated!");
      router.refresh();
    }
    setHeroAction(null);
  }

  async function saveTheme(apply: boolean) {
    setFormError(null);
    const trimmedName = formName.trim();
    if (!trimmedName) {
      const msg = "Please enter a theme name.";
      setFormError(msg);
      showFlash(msg, "error");
      nameInputRef.current?.focus();
      return;
    }
    const primary = formPrimary.trim();
    const accent = formAccent.trim();
    const bg = formBg.trim();
    const heroBg = formHeroBg.trim();
    const validColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
    if (![primary, accent, bg, heroBg].every(validColor)) {
      const msg = "Enter valid 6-digit hex colours (e.g. #0b1b3f).";
      setFormError(msg);
      showFlash(msg, "error");
      return;
    }
    setCreatingAction(apply ? "apply" : "save");

    const newTheme: CustomTheme = {
      id: createThemeId(),
      name: trimmedName,
      primaryColor: primary,
      accentColor: accent,
      bgColor: bg,
      heroBg,
      createdAt: new Date().toISOString(),
    };
    const newLibrary = [...library, newTheme];

    const payload: Record<string, string> = {
      "theme.library": JSON.stringify(newLibrary),
    };

    const configToApply: ThemeConfig | null = apply
      ? {
          preset: "custom",
          primaryColor: newTheme.primaryColor,
          accentColor: newTheme.accentColor,
          bgColor: newTheme.bgColor,
          heroBg: newTheme.heroBg,
          customId: newTheme.id,
        }
      : null;
    if (configToApply) payload["theme.config"] = JSON.stringify(configToApply);

    const ok = await postSettings(payload);
    if (ok) {
      setLibrary(newLibrary);
      if (configToApply) {
        setActive(configToApply);
        setHeroInput(getEffectiveHeroBg(configToApply));
      }
      setCreating(false);
      setFormName("");
      setFormPrimary("#0b1b3f");
      setFormAccent("#c1121f");
      setFormHeroBg("#060e22");
      setFormBg("#ffffff");
      setFormError(null);
      showFlash(apply ? "Theme created and applied!" : "Theme saved to library.");
      router.refresh();
    }
    setCreatingAction(null);
  }

  async function deleteTheme(id: string) {
    const updated = library.filter((t) => t.id !== id);
    const ok = await postSettings({ "theme.library": JSON.stringify(updated) });
    if (ok) {
      setLibrary(updated);
      if (active.customId === id) {
        const config: ThemeConfig = { preset: "classic" };
        await postSettings({ "theme.config": JSON.stringify(config) });
        setActive(config);
        setHeroInput(getEffectiveHeroBg(config));
      }
      showFlash("Theme deleted.");
      router.refresh();
    }
  }

  function openCreate() {
    setFormName("");
    setFormPrimary("#0b1b3f");
    setFormAccent("#c1121f");
    setFormHeroBg("#060e22");
    setFormBg("#ffffff");
    setFormError(null);
    setCreating(true);
  }

  const defaultHeroForActive = getDefaultHeroBg(active);
  const hasHeroOverride =
    Boolean(active.heroBg) && active.heroBg?.toLowerCase() !== defaultHeroForActive.toLowerCase();

  return (
    <div className="flex flex-col gap-10 max-w-3xl">

      {/* Flash message */}
      {flash && (
        <div className="flex items-center gap-2 rounded-lg bg-[var(--navy-50)] border border-[var(--navy-200)] px-4 py-2.5 text-sm font-medium text-[var(--navy-700)]">
          <CheckCircle2 size={15} />
          {flash}
        </div>
      )}

      {/* ── Built-in Presets ───────────────────────────────── */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-base">Built-in Presets</h2>
          <p className="text-sm text-[var(--muted-foreground)]">Ready-made colour palettes — click Apply to use one.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {PRESET_ORDER.map((key) => {
            const p = PRESETS[key];
            const isActive = active.preset === key && !active.customId;
            return (
              <div
                key={key}
                className={cn(
                  "flex flex-col items-center gap-3 rounded-xl border-2 p-4 transition-all",
                  isActive
                    ? "border-[var(--navy-900)] bg-[var(--navy-50)]"
                    : "border-[var(--border)] bg-white"
                )}
              >
                <div className="flex gap-1">
                  <div className="w-5 h-9 rounded-l-full" style={{ background: p.swatch1 }} />
                  <div className="w-5 h-9 rounded-r-full" style={{ background: p.swatch2 }} />
                </div>
                <div className="text-center">
                  <div className="text-xs font-semibold">{p.label}</div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{p.desc}</div>
                </div>
                {isActive ? (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--navy-900)]">
                    <CheckCircle2 size={12} /> Active
                  </span>
                ) : (
                  <button
                    disabled={busy}
                    onClick={() => applyPreset(key)}
                    className="text-[11px] font-semibold text-[var(--navy-700)] hover:text-[var(--navy-900)] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Apply
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Hero Section Background ────────────────────────── */}
      <section className="rounded-xl border border-[var(--border)] bg-white p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-base">Hero Section Background</h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            Customize the homepage hero banner background colour for the active theme.
          </p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <ColorField label="Hero Background Colour" value={heroInput} onChange={setHeroInput} />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => updateActiveHeroBg(heroInput)}
            >
              {busy && heroAction === "save" ? (
                <><Loader2 size={14} className="animate-spin" /> Saving…</>
              ) : (
                "Update Hero Colour"
              )}
            </Button>
            {hasHeroOverride && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => updateActiveHeroBg(null)}
              >
                {busy && heroAction === "reset" ? (
                  <><Loader2 size={14} className="animate-spin" /> Resetting…</>
                ) : (
                  <><RotateCcw size={13} aria-hidden /> Reset Default</>
                )}
              </Button>
            )}
          </div>
        </div>
        <div
          className="rounded-lg border border-[var(--border)] px-5 py-4 text-white flex items-center justify-between gap-3"
          style={{ background: /^#[0-9a-f]{6}$/i.test(heroInput) ? heroInput : defaultHeroForActive }}
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/70">Homepage Hero Preview</p>
            <p className="font-display font-black text-lg">Say NO to Retail Prices.</p>
          </div>
          <span className="font-mono text-xs rounded bg-black/25 px-2 py-1 text-white/90">
            {heroInput.toUpperCase()}
          </span>
        </div>
      </section>

      {/* ── My Custom Themes ──────────────────────────────── */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-base">My Custom Themes</h2>
            <p className="text-sm text-[var(--muted-foreground)]">Themes you&apos;ve created. Apply or delete any time.</p>
          </div>
          {!creating && (
            <Button type="button" variant="outline" size="sm" onClick={openCreate} className="shrink-0 gap-1.5">
              <Plus size={14} /> Create Theme
            </Button>
          )}
        </div>

        {library.length === 0 && !creating && (
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[var(--border)] p-10 text-center">
            <Palette size={28} className="text-[var(--muted-foreground)]" />
            <div>
              <p className="font-medium text-sm">No custom themes yet</p>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Create your own colour scheme below.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={openCreate} className="gap-1.5">
              <Plus size={14} /> Create Theme
            </Button>
          </div>
        )}

        {library.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {library.map((theme) => {
              const isActive = active.customId === theme.id;
              return (
                <div
                  key={theme.id}
                  className={cn(
                    "flex flex-col items-center gap-3 rounded-xl border-2 p-4 transition-all",
                    isActive
                      ? "border-[var(--navy-900)] bg-[var(--navy-50)]"
                      : "border-[var(--border)] bg-white"
                  )}
                >
                  <div className="flex gap-1">
                    <div className="w-4 h-9 rounded-l-full" style={{ background: theme.heroBg ?? theme.primaryColor }} title="Hero" />
                    <div className="w-4 h-9" style={{ background: theme.primaryColor }} title="Primary" />
                    <div className="w-4 h-9 rounded-r-full" style={{ background: theme.accentColor }} title="Accent" />
                  </div>
                  <div className="text-center w-full">
                    <div className="text-xs font-semibold truncate">{theme.name}</div>
                    <div className="text-[10px] text-[var(--muted-foreground)] font-mono mt-0.5 truncate">
                      {theme.primaryColor} · {theme.accentColor}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--navy-900)]">
                        <CheckCircle2 size={12} /> Active
                      </span>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() => applyCustom(theme)}
                        className="text-[11px] font-semibold text-[var(--navy-700)] hover:text-[var(--navy-900)] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Apply
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => deleteTheme(theme.id)}
                      className="text-[var(--muted-foreground)] hover:text-red-600 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ml-1"
                      title="Delete theme"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Create form ──────────────────────────────────── */}
        {creating && (
          <form
            ref={formRef}
            onSubmit={(e) => {
              e.preventDefault();
              void saveTheme(true);
            }}
            className="rounded-xl border border-[var(--border)] bg-white p-6 flex flex-col gap-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">New Theme</h3>
              <button type="button" disabled={busy} onClick={() => setCreating(false)} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-50">
                <X size={16} />
              </button>
            </div>

            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="theme-name">Theme Name</Label>
              <input
                ref={nameInputRef}
                id="theme-name"
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Summer Sale, Dark Mode, Brand 2025…"
                maxLength={40}
                disabled={busy}
                className="flex h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-4 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            {/* Colour pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorField label="Primary (navbar, headings)" value={formPrimary} onChange={setFormPrimary} />
              <ColorField label="Accent (buttons, prices)" value={formAccent} onChange={setFormAccent} />
              <ColorField label="Hero Background" value={formHeroBg} onChange={setFormHeroBg} />
              <ColorField label="Page Background" value={formBg} onChange={setFormBg} />
            </div>

            {/* Live preview */}
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)] mb-2">Live Preview</p>
              <LivePreview primary={formPrimary} accent={formAccent} bg={formBg} heroBg={formHeroBg} />
            </div>

            {formError && (
              <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              <Button type="submit" variant="primary" size="md" disabled={busy}>
                {busy && creatingAction === "apply" ? (
                  <><Loader2 size={14} className="animate-spin" /> Creating…</>
                ) : "Save & Apply"}
              </Button>
              <Button type="button" variant="outline" size="md" disabled={busy} onClick={() => saveTheme(false)}>
                {busy && creatingAction === "save" ? (
                  <><Loader2 size={14} className="animate-spin" /> Creating…</>
                ) : "Save Only"}
              </Button>
              <Button type="button" variant="outline" size="md" disabled={busy} onClick={() => setCreating(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

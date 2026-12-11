"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Trash2, Plus, X, Palette, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useSaveAdminSettingsMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  PRESETS, PRESET_ORDER,
  type ThemeConfig, type CustomTheme,
} from "@/lib/theme";

interface Props {
  activeConfig: ThemeConfig;
  library: CustomTheme[];
}

function LivePreview({ primary, accent, bg }: { primary: string; accent: string; bg: string }) {
  return (
    <div
      className="rounded-xl border border-[var(--border)] overflow-hidden shadow-sm"
      style={{ "--p": primary, "--a": accent, "--b": bg } as React.CSSProperties}
    >
      <div className="flex items-center gap-3 px-4 py-3" style={{ background: "var(--p)" }}>
        <span className="text-white font-black text-lg tracking-tight">A1</span>
        <span className="text-white/60 text-sm">Liquidation</span>
        <div className="ml-auto flex gap-3 text-white/70 text-xs">
          <span>Shop</span><span>About</span><span>Visit</span>
        </div>
      </div>
      <div className="p-5 flex flex-col gap-4" style={{ background: "var(--b)" }}>
        <div>
          <h3 className="font-bold text-lg" style={{ color: "var(--p)" }}>Big Savings. Every Day.</h3>
          <p className="text-sm text-gray-500">Home Depot, Costco, Target & Amazon — 50% to 80% off retail.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button type="button" className="px-5 py-2 rounded-lg text-white text-sm font-semibold" style={{ background: "var(--a)" }}>
            Shop Now
          </button>
          <span className="text-xl font-black tabular-nums" style={{ color: "var(--a)" }}>$24.99</span>
          <span className="text-sm text-gray-400 line-through">$89.99</span>
        </div>
        <div className="flex gap-2">
          <span className="text-xs font-bold px-2 py-1 rounded text-white" style={{ background: "var(--p)" }}>Deal of the Day</span>
          <span className="text-xs font-bold px-2 py-1 rounded text-white" style={{ background: "var(--a)" }}>From $1</span>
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

  // create form state
  const [creating, setCreating] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPrimary, setFormPrimary] = useState("#0b1b3f");
  const [formAccent, setFormAccent] = useState("#c1121f");
  const [formBg, setFormBg] = useState("#ffffff");
  const [formError, setFormError] = useState<string | null>(null);

  const [creatingAction, setCreatingAction] = useState<"apply" | "save" | null>(null);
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
      customId: theme.id,
    };
    const ok = await postSettings({ "theme.config": JSON.stringify(config) });
    if (ok) {
      setActive(config);
      showFlash("Theme applied!");
      router.refresh();
    }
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
    const validColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
    if (![primary, accent, bg].every(validColor)) {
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
        customId: newTheme.id,
      }
      : null;
    if (configToApply) payload["theme.config"] = JSON.stringify(configToApply);

    const ok = await postSettings(payload);
    if (ok) {
      setLibrary(newLibrary);
      if (configToApply) setActive(configToApply);
      setCreating(false);
      setFormName("");
      setFormPrimary("#0b1b3f");
      setFormAccent("#c1121f");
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
      // if deleted theme was active, reset to classic
      if (active.customId === id) {
        const config: ThemeConfig = { preset: "classic" };
        await postSettings({ "theme.config": JSON.stringify(config) });
        setActive(config);
      }
      showFlash("Theme deleted.");
      router.refresh();
    }
  }

  function openCreate() {
    setFormName("");
    setFormPrimary("#0b1b3f");
    setFormAccent("#c1121f");
    setFormBg("#ffffff");
    setFormError(null);
    setCreating(true);
  }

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
                    <div className="w-5 h-9 rounded-l-full" style={{ background: theme.primaryColor }} />
                    <div className="w-5 h-9 rounded-r-full" style={{ background: theme.accentColor }} />
                  </div>
                  <div className="text-center w-full">
                    <div className="text-xs font-semibold truncate">{theme.name}</div>
                    <div className="text-[10px] text-[var(--muted-foreground)] font-mono mt-0.5">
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <ColorField label="Primary (navbar, headings)" value={formPrimary} onChange={setFormPrimary} />
              <ColorField label="Accent (buttons, prices)" value={formAccent} onChange={setFormAccent} />
              <ColorField label="Background" value={formBg} onChange={setFormBg} />
            </div>

            {/* Live preview */}
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)] mb-2">Live Preview</p>
              <LivePreview primary={formPrimary} accent={formAccent} bg={formBg} />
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

"use client";
import { useState } from "react";
import { CheckCircle, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRESETS, PRESET_ORDER, type ThemeConfig } from "@/lib/theme";

interface ThemeEditorProps {
  initialConfig: ThemeConfig;
}

export function ThemeEditor({ initialConfig }: ThemeEditorProps) {
  const [preset, setPreset] = useState(initialConfig.preset);
  const [primary, setPrimary] = useState(initialConfig.primaryColor ?? "#0b1b3f");
  const [accent, setAccent] = useState(initialConfig.accentColor ?? "#c1121f");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewPrimary = preset === "custom"
    ? primary
    : (PRESETS[preset]?.swatch1 ?? "#0b1b3f");
  const previewAccent = preset === "custom"
    ? accent
    : (PRESETS[preset]?.swatch2 ?? "#c1121f");

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);

    const config: ThemeConfig = {
      preset: preset as ThemeConfig["preset"],
      ...(preset === "custom" ? { primaryColor: primary, accentColor: accent } : {}),
    };

    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ "theme.config": JSON.stringify(config) }),
    }).catch(() => null);

    setSaving(false);
    if (!res?.ok) { setError("Failed to save theme."); return; }
    setSaved(true);
  }

  async function handleReset() {
    setPreset("classic");
    setPrimary("#0b1b3f");
    setAccent("#c1121f");
  }

  return (
    <div className="flex flex-col gap-8 max-w-2xl">

      {/* Preset grid */}
      <div>
        <p className="text-sm font-medium text-[var(--muted-foreground)] mb-3">Choose a preset</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {PRESET_ORDER.map((key) => {
            const p = PRESETS[key];
            const isSelected = preset === key;
            return (
              <button
                key={key}
                onClick={() => setPreset(key)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-[var(--navy-900)] bg-[var(--navy-50)]"
                    : "border-[var(--border)] bg-white hover:border-[var(--navy-300)] hover:bg-[var(--muted)]"
                )}
              >
                {key === "custom" ? (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 via-pink-400 to-orange-400 flex items-center justify-center">
                    <Palette size={14} className="text-white" />
                  </div>
                ) : (
                  <div className="flex gap-1">
                    <div className="w-4 h-8 rounded-l-full" style={{ background: p.swatch1 }} />
                    <div className="w-4 h-8 rounded-r-full" style={{ background: p.swatch2 }} />
                  </div>
                )}
                <div className="text-center">
                  <div className={cn("text-xs font-semibold leading-tight", isSelected ? "text-[var(--navy-900)]" : "text-[var(--foreground)]")}>
                    {p.label}
                  </div>
                  <div className="text-[10px] text-[var(--muted-foreground)] leading-tight mt-0.5">{p.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom colour pickers */}
      {preset === "custom" && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-4 flex flex-col gap-4">
          <p className="text-sm font-semibold">Custom Colours</p>
          <div className="flex flex-col sm:flex-row gap-4">
            <label className="flex flex-col gap-1.5 flex-1">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Primary Colour</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-[var(--border)] cursor-pointer p-0.5 bg-white"
                />
                <span className="text-sm font-mono text-[var(--foreground)]">{primary}</span>
              </div>
            </label>
            <label className="flex flex-col gap-1.5 flex-1">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Accent / CTA Colour</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-[var(--border)] cursor-pointer p-0.5 bg-white"
                />
                <span className="text-sm font-mono text-[var(--foreground)]">{accent}</span>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* Live preview */}
      <div>
        <p className="text-sm font-medium text-[var(--muted-foreground)] mb-3">Live preview</p>
        <div
          className="rounded-xl border border-[var(--border)] overflow-hidden shadow-sm"
          style={{ "--p": previewPrimary, "--a": previewAccent } as React.CSSProperties}
        >
          {/* Nav bar */}
          <div
            className="flex items-center gap-3 px-4 py-3"
            style={{ background: "var(--p)" }}
          >
            <span className="text-white font-black text-lg tracking-tight">A1</span>
            <span className="text-white/60 text-sm">Liquidation</span>
            <div className="ml-auto flex gap-3 text-white/70 text-xs">
              <span>Shop</span><span>About</span><span>Visit</span>
            </div>
          </div>

          {/* Body */}
          <div className="bg-white p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-bold text-lg" style={{ color: "var(--p)" }}>
                Big Savings. Every Day.
              </h2>
              <p className="text-sm text-gray-500">
                Home Depot, Costco, Target & Amazon — 50–80% off retail.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="px-5 py-2 rounded-lg text-white text-sm font-semibold"
                style={{ background: "var(--a)" }}
              >
                Shop Now
              </button>
              <span
                className="text-xl font-black tabular-nums"
                style={{ color: "var(--a)" }}
              >
                $24.99
              </span>
              <span className="text-sm text-gray-400 line-through">$89.99</span>
            </div>
            <div className="flex gap-2">
              <span
                className="inline-block text-xs font-bold px-2 py-1 rounded"
                style={{ background: "var(--p)", color: "white" }}
              >
                Deal of the Day
              </span>
              <span
                className="inline-block text-xs font-bold px-2 py-1 rounded"
                style={{ background: "var(--a)", color: "white" }}
              >
                From $1
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <Button type="button" variant="primary" size="md" disabled={saving} onClick={handleSave}>
          {saving ? "Saving…" : "Save Theme"}
        </Button>
        <Button type="button" variant="outline" size="md" onClick={handleReset}>
          Reset to Default
        </Button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-green-700 font-medium">
            <CheckCircle size={15} aria-hidden /> Saved — refresh the site to see changes
          </span>
        )}
      </div>
    </div>
  );
}

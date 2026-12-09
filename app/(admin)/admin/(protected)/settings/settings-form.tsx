"use client";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CheckCircle, Upload, Loader2 } from "lucide-react";
import Image from "next/image";

interface SettingsFormProps {
  initialData: Record<string, string>;
}

const FIELDS = [
  { key: "businessName",   label: "Business Name",        type: "text" },
  { key: "tagline",        label: "Tagline",              type: "text" },
  { key: "phone",          label: "Phone Number",         type: "tel" },
  { key: "email",          label: "Contact Email",        type: "email" },
  { key: "address",        label: "Address",              type: "text" },
  { key: "domain",         label: "Site Domain",          type: "text", placeholder: "https://a1liquidation.example" },
  { key: "googleReviewUrl",label: "Google Review URL",    type: "url" },
  { key: "socialFacebook", label: "Facebook URL",         type: "url" },
  { key: "socialInstagram",label: "Instagram URL",        type: "url" },
  { key: "socialTikTok",   label: "TikTok URL",           type: "url" },
];

export function SettingsForm({ initialData }: SettingsFormProps) {
  const [data, setData] = useState<Record<string, string>>(initialData);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  async function handleLogoUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setLogoUploading(true);
    setLogoError(null);

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/admin/upload", { method: "POST", body: form }).catch(() => null);
    const json = await res?.json().catch(() => ({})) as { asset?: { url: string }; error?: string };

    setLogoUploading(false);
    if (!res?.ok || !json.asset?.url) {
      setLogoError(json.error ?? "Upload failed");
      return;
    }
    setData((d) => ({ ...d, logoUrl: json.asset!.url }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => null);

    setSaving(false);
    if (!res?.ok) {
      setError("Failed to save settings.");
      return;
    }
    setSaved(true);
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">

      {/* Logo upload */}
      <div className="flex flex-col gap-2">
        <Label>Store Logo</Label>
        <div className="flex items-center gap-4">
          <div className="relative h-14 w-40 rounded-lg border border-[var(--border)] bg-[var(--muted)] overflow-hidden flex items-center justify-center">
            {data.logoUrl ? (
              <Image src={data.logoUrl} alt="Logo preview" fill className="object-contain p-1" />
            ) : (
              <span className="text-xs text-[var(--muted-foreground)]">No logo</span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(e) => handleLogoUpload(e.target.files)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={logoUploading}
              onClick={() => logoInputRef.current?.click()}
            >
              {logoUploading ? (
                <><Loader2 size={14} className="animate-spin" /> Uploading…</>
              ) : (
                <><Upload size={14} /> Upload Logo</>
              )}
            </Button>
            {logoError && <p className="text-xs text-red-600">{logoError}</p>}
            <p className="text-xs text-[var(--muted-foreground)]">JPEG, PNG, WebP · max 10 MB</p>
          </div>
        </div>
      </div>

      {/* Text fields */}
      {FIELDS.map(({ key, label, type, placeholder }) => (
        <div key={key} className="flex flex-col gap-1.5">
          <Label htmlFor={key}>{label}</Label>
          <Input
            id={key}
            type={type}
            placeholder={placeholder}
            value={data[key] ?? ""}
            onChange={(e) => setData({ ...data, [key]: e.target.value })}
          />
        </div>
      ))}

      {error && (
        <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="md" disabled={saving}>
          {saving ? "Saving…" : "Save Settings"}
        </Button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-green-700 font-medium">
            <CheckCircle size={15} aria-hidden /> Saved
          </span>
        )}
      </div>
    </form>
  );
}

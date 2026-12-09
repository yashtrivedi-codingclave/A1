"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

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
    <form onSubmit={handleSave} className="flex flex-col gap-5">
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

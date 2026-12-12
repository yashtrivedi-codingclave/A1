"use client";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CheckCircle, Upload, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import Image from "next/image";
import { cloudinaryFaviconUrl, cloudinarySrc, isCloudinaryImageUrl, storefrontImages } from "@/lib/storefront-images";
import { useSaveAdminSettingsMutation, useUploadAdminImageMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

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
  { key: "socialFacebook", label: "Facebook URL",         type: "url", placeholder: "https://facebook.com/your-page" },
  { key: "socialInstagram",label: "Instagram URL",        type: "url", placeholder: "https://instagram.com/your-page" },
  { key: "socialYouTube",  label: "YouTube URL",          type: "url", placeholder: "https://youtube.com/@your-channel" },
  { key: "socialTikTok",   label: "TikTok URL",           type: "url", placeholder: "https://tiktok.com/@your-page" },
];

export function SettingsForm({ initialData }: SettingsFormProps) {
  const [data, setData] = useState<Record<string, string>>(initialData);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoError,        setLogoError]        = useState<string | null>(null);
  const logoInputRef    = useRef<HTMLInputElement>(null);
  const [faviconError,     setFaviconError]     = useState<string | null>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const [uploadLogoImage, { isLoading: logoUploading }] = useUploadAdminImageMutation();
  const [uploadFaviconImage, { isLoading: faviconUploading }] = useUploadAdminImageMutation();
  const [saveSettings, { isLoading: saving }] = useSaveAdminSettingsMutation();

  async function handleLogoUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setLogoError(null);

    const form = new FormData();
    form.append("file", file);

    let json;
    try {
      json = await uploadLogoImage(form).unwrap();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Upload failed");
      setLogoError(msg);
      toast.error(msg);
      return;
    }

    if (!json.asset?.url) {
      const msg = json.error ?? "Upload failed";
      setLogoError(msg);
      toast.error(msg);
      return;
    }
    setData((d) => ({ ...d, logoUrl: json.asset!.url, faviconUrl: json.asset!.url }));
    toast.success("Logo uploaded!");
  }

  async function handleFaviconUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setFaviconError(null);

    const form = new FormData();
    form.append("file", file);

    let json;
    try {
      json = await uploadFaviconImage(form).unwrap();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Upload failed");
      setFaviconError(msg);
      toast.error(msg);
      return;
    }

    if (!json.asset?.url) {
      const msg = json.error ?? "Upload failed";
      setFaviconError(msg);
      toast.error(msg);
      return;
    }
    setData((d) => ({ ...d, faviconUrl: json.asset!.url }));
    toast.success("Favicon uploaded!");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setError(null);

    try {
      await saveSettings(data).unwrap();
      setSaved(true);
      toast.success("Settings saved!");
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Failed to save settings.");
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">

      {/* Logo upload */}
      <div className="flex flex-col gap-2">
        <Label>Store Logo</Label>
        <div className="flex items-center gap-4">
          <div className="relative h-14 w-40 rounded-lg border border-[var(--border)] bg-[var(--muted)] overflow-hidden flex items-center justify-center">
            <Image
              src={cloudinarySrc(data.logoUrl, storefrontImages.logo)}
              alt="Logo preview"
              fill
              className="object-contain p-1"
            />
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
            <p className="text-xs text-[var(--muted-foreground)]">Uploads to Cloudinary · also used as the favicon</p>
          </div>
        </div>
      </div>

      {/* Favicon upload */}
      <div className="flex flex-col gap-2">
        <Label>Favicon</Label>
        <div className="flex items-center gap-4">
          <div className="relative h-10 w-10 rounded-lg border border-[var(--border)] bg-[var(--muted)] overflow-hidden flex items-center justify-center">
            <Image
              src={cloudinaryFaviconUrl(
                isCloudinaryImageUrl(data.faviconUrl)
                  ? data.faviconUrl
                  : cloudinarySrc(data.logoUrl, storefrontImages.favicon),
                64,
              )}
              alt="Favicon preview"
              fill
              className="object-contain p-1"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <input
              ref={faviconInputRef}
              type="file"
              accept="image/png,image/x-icon,image/svg+xml,image/webp"
              className="sr-only"
              onChange={(e) => handleFaviconUpload(e.target.files)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={faviconUploading}
              onClick={() => faviconInputRef.current?.click()}
            >
              {faviconUploading ? (
                <><Loader2 size={14} className="animate-spin" /> Uploading…</>
              ) : (
                <><Upload size={14} /> Upload Favicon</>
              )}
            </Button>
            {faviconError && <p className="text-xs text-red-600">{faviconError}</p>}
            <p className="text-xs text-[var(--muted-foreground)]">Cloudinary · defaults to the store logo</p>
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

      {/* Search engines */}
      <fieldset className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--muted)]/40 p-4">
        <legend className="px-2 text-sm font-bold">Search Engines (SEO)</legend>
        <p className="text-xs text-[var(--muted-foreground)]">
          Paste the verification code from Google Search Console (HTML tag method) and Bing Webmaster Tools. You can paste either the code or the whole
          &lt;meta&gt; tag. Then submit your sitemap in each tool.
        </p>
        {[
          { key: "googleSiteVerification", label: "Google Search Console verification", placeholder: "e.g. AbC123xyz… or the full <meta> tag" },
          { key: "bingSiteVerification", label: "Bing Webmaster verification", placeholder: "e.g. 1A2B3C4D5E… or the full <meta> tag" },
        ].map(({ key, label, placeholder }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <Label htmlFor={key}>{label}</Label>
            <Input id={key} placeholder={placeholder} value={data[key] ?? ""} onChange={(e) => setData({ ...data, [key]: e.target.value })} />
          </div>
        ))}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
          {[
            { href: "/sitemap.xml", label: "sitemap.xml" },
            { href: "/robots.txt", label: "robots.txt" },
            { href: "/llms.txt", label: "llms.txt" },
            { href: "/llms-full.txt", label: "llms-full.txt" },
          ].map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener" className="text-[var(--accent)] underline">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </fieldset>

      {error && (
        <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="md" disabled={saving || logoUploading || faviconUploading}>
          {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Save Settings"}
        </Button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-[var(--navy-700)] font-medium">
            <CheckCircle size={15} aria-hidden /> Saved
          </span>
        )}
      </div>
    </form>
  );
}

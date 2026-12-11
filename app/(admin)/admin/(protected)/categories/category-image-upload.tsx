"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Upload, Loader2, X } from "lucide-react";
import { cloudinarySrcOrNull } from "@/lib/storefront-images";

interface Props {
  categoryId: string;
  currentImage: string | null;
}

export function CategoryImageUpload({ categoryId, currentImage }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [image,     setImage]     = useState<string | null>(cloudinarySrcOrNull(currentImage));
  const [uploading, setUploading] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  async function handleUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);

    const form = new FormData();
    form.append("file", file);

    const upRes  = await fetch("/api/admin/upload", { method: "POST", body: form }).catch(() => null);
    const upJson = await upRes?.json().catch(() => ({})) as { asset?: { url: string }; error?: string };

    if (!upRes?.ok || !upJson.asset?.url) {
      setUploading(false);
      setError(upJson.error ?? "Upload failed");
      return;
    }

    const saveRes = await fetch(`/api/admin/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: upJson.asset.url }),
    });

    setUploading(false);
    if (!saveRes.ok) { setError("Save failed"); return; }

    setImage(upJson.asset.url);
    router.refresh();
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleRemove() {
    setError(null);
    await fetch(`/api/admin/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: null }),
    });
    setImage(null);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative h-10 w-10 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--muted)] overflow-hidden flex items-center justify-center">
        {cloudinarySrcOrNull(image) ? (
          <>
            <Image src={cloudinarySrcOrNull(image)!} alt="Category image" fill className="object-cover" />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-0 right-0 rounded-bl-md bg-black/60 p-0.5 text-white hover:bg-black/80"
              aria-label="Remove image"
            >
              <X size={10} />
            </button>
          </>
        ) : (
          <span className="text-[9px] text-[var(--muted-foreground)] text-center leading-tight px-0.5">No img</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={(e) => handleUpload(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        title="Upload image"
        className="flex items-center justify-center rounded-lg border border-[var(--border)] bg-white p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors disabled:opacity-50"
      >
        {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
      </button>

      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

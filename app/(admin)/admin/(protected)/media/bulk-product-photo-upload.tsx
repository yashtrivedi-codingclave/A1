"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { ProductPhotoPreview } from "@/lib/bulk-product-photos";

const endpoint = "/api/admin/products/bulk-images";
type UploadResult = { state: "uploading" | "done" | "failed"; message: string };

export function BulkProductPhotoUpload({ missingCount }: { missingCount: number }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<ProductPhotoPreview[]>([]);
  const [results, setResults] = useState<Record<number, UploadResult>>({});
  const [phase, setPhase] = useState<"idle" | "preview" | "upload">("idle");
  const [error, setError] = useState("");
  const ready = rows.flatMap((row, index) => row.state === "ready" && results[index]?.state !== "done" ? [index] : []);
  const complete = Object.values(results).filter(({ state }) => state === "done").length;

  async function selectPhotos(selected: FileList | null) {
    if (!selected?.length) return;
    const nextFiles = Array.from(selected);
    setFiles(nextFiles);
    setRows([]);
    setResults({});
    setError("");
    setPhase("preview");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: nextFiles.map(({ name, size }) => ({ name, size })) }),
      });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.rows)) throw new Error(data.error ?? "Could not match the selected photos.");
      setRows(data.rows);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not match the selected photos.");
    } finally {
      setPhase("idle");
    }
  }

  async function uploadPhotos() {
    setPhase("upload");
    async function uploadPhoto(index: number) {
      setResults((current) => ({ ...current, [index]: { state: "uploading", message: "Uploading to Cloudinary…" } }));
      try {
        const form = new FormData();
        form.set("file", files[index]);
        const response = await fetch(endpoint, { method: "POST", body: form });
        const data = await response.json().catch(() => null);
        if (!response.ok || typeof data?.attached !== "number") {
          throw new Error(data?.error ?? "Upload failed. Try again.");
        }
        const message = data.attached === 0
          ? "Matching listings already have photos."
          : `Photo added to ${data.attached} listing${data.attached === 1 ? "" : "s"}.`;
        setResults((current) => ({ ...current, [index]: { state: "done", message } }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed. Try again.";
        setResults((current) => ({ ...current, [index]: { state: "failed", message } }));
      }
    }

    for (let offset = 0; offset < ready.length; offset += 3) {
      await Promise.all(ready.slice(offset, offset + 3).map(uploadPhoto));
    }
    setPhase("idle");
    router.refresh();
  }

  return (
    <section id="bulk-product-photos" className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-4 sm:p-5">
      <div>
        <h2 className="text-base font-bold">Bulk product photos</h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          {missingCount === 0 ? "Every active listing has a photo." : `${missingCount} active listings still need a photo.`}
        </p>
      </div>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Select photos
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.avif"
          multiple
          disabled={phase !== "idle"}
          onChange={(event) => {
            void selectPhotos(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
          className="max-w-full rounded border border-[var(--border)] p-2 text-sm file:mr-2 file:rounded file:border-0 file:bg-[var(--muted)] file:px-2 file:py-1 disabled:opacity-50"
        />
      </label>
      <p className="text-xs text-[var(--muted-foreground)]">
        Use filenames such as <code>HD-1015546121.jpg</code> or <code>COSTCO-1865475.jpg</code>.
        JPEG, PNG, WebP or AVIF, up to 4 MB per photo.
      </p>
      {error && <p role="alert" className="text-sm text-[var(--destructive)]">{error}</p>}
      {rows.length > 0 && (
        <ul className="max-h-96 overflow-auto divide-y divide-[var(--border)] rounded border border-[var(--border)]">
          {rows.map((row, index) => (
            <li key={index} className="flex flex-col gap-1 px-3 py-2 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="break-all font-medium">{row.name}</p>
                {row.title && <p className="text-xs text-[var(--muted-foreground)]">{row.title}</p>}
                {row.listings != null && results[index]?.state !== "done" && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {row.listings} matching · {row.missing} need a photo
                  </p>
                )}
              </div>
              <p className={row.state === "blocked" || results[index]?.state === "failed"
                ? "text-xs text-[var(--destructive)]"
                : "text-xs text-[var(--muted-foreground)]"}>
                {results[index]?.message ?? row.message}
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {ready.length > 0 && (
          <Button type="button" variant="primary" size="sm" disabled={phase !== "idle"} onClick={uploadPhotos}>
            Upload {ready.length} {ready.length === 1 ? "photo" : "photos"}
          </Button>
        )}
        <p role="status" className="text-xs text-[var(--muted-foreground)]">
          {phase === "preview" ? "Checking for matching listings…" : phase === "upload" ? "Uploading photos…" : ""}
          {complete > 0 && ` ${complete} ${complete === 1 ? "file" : "files"} processed.`}
        </p>
      </div>
    </section>
  );
}

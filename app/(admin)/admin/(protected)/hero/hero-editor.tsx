"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { HERO_DESKTOP_RATIO, HERO_MOBILE_RATIO, HOME_HERO_KEY, MAX_HERO_SLIDES, type HeroSlide } from "@/lib/home-hero";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";

const variants = [
  { key: "desktop", label: "Desktop · 17:4", size: "2040 × 480 px", ratio: HERO_DESKTOP_RATIO },
  { key: "mobile", label: "Mobile · 4:5", size: "960 × 1200 px", ratio: HERO_MOBILE_RATIO },
] as const;

export function HeroEditor({ initialSlides }: { initialSlides: HeroSlide[] }) {
  const [slides, setSlides] = useState(initialSlides);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();

  function update(id: string, change: Partial<HeroSlide>) {
    setSlides((current) => current.map((slide) => slide.id === id ? { ...slide, ...change } : slide));
  }

  function move(index: number, direction: -1 | 1) {
    setSlides((current) => {
      const next = current.slice();
      [next[index], next[index + direction]] = [next[index + direction], next[index]];
      return next;
    });
  }

  async function upload(id: string, variant: "desktop" | "mobile", file?: File) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setFeedback({ error: true, message: "Choose an image up to 4 MB." });
      return;
    }
    setBusy(true);
    setFeedback(undefined);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await response.json().catch(() => null);
      if (!response.ok || !isCloudinaryImageUrl(data?.asset?.url)) {
        throw new Error(data?.error ?? "Unable to upload this image.");
      }
      update(id, { [variant]: data.asset.url });
      setFeedback({ error: false, message: "Image uploaded. Review the crop before publishing." });
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "Image upload failed." });
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    setBusy(true);
    setFeedback(undefined);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [HOME_HERO_KEY]: JSON.stringify(slides) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not publish slides.");
      setFeedback({ error: false, message: "Homepage hero published." });
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "Could not publish slides." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header>
        <h1 className="font-display text-2xl font-black">Homepage Hero</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Preview the exact crops shown on the homepage. Use a desktop image and an optional mobile image for each slide.
        </p>
        <p className="mt-1 text-xs text-[var(--muted-foreground)]">JPEG, PNG, WebP or AVIF, up to 4 MB per image.</p>
      </header>
      {slides.length === 0 && (
        <p className="rounded border border-[var(--border)] p-4 text-sm">Add a slide to display the carousel on the homepage.</p>
      )}
      {slides.map((slide, index) => (
        <section key={slide.id} aria-label={`Slide ${index + 1}`} className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Slide {index + 1}</h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" type="button" disabled={busy || index === 0} onClick={() => move(index, -1)}>Move up</Button>
              <Button variant="outline" size="sm" type="button" disabled={busy || index === slides.length - 1} onClick={() => move(index, 1)}>Move down</Button>
              <Button variant="ghost" size="sm" type="button" disabled={busy} onClick={() => setSlides((old) => old.filter((item) => item.id !== slide.id))}>Remove slide</Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {variants.map((variant) => {
              const source = slide[variant.key] || slide.desktop;
              return (
                <div key={variant.key} className="min-w-0 space-y-2">
                  <div className={`relative ${variant.ratio} overflow-hidden rounded-lg bg-[var(--muted)]`}>
                    {source ? <Image src={source} alt={slide.alt} fill sizes="(min-width: 768px) 420px, 100vw"
                      className={variant.key === "desktop" ? "object-cover object-[center_25%]"
                        : slide.mobile ? "object-cover" : "object-cover object-[89%_center]"} /> : (
                      <span className="absolute inset-0 grid place-items-center text-sm text-[var(--muted-foreground)]">{variant.label}</span>
                    )}
                  </div>
                  <label className="block text-sm font-medium">
                    {variant.label} <span className="font-normal text-[var(--muted-foreground)]">· {variant.size} recommended</span>
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.avif" disabled={busy}
                      className="mt-1 block max-w-full rounded border border-[var(--border)] p-2 text-xs"
                      onChange={(event) => {
                        void upload(slide.id, variant.key, event.currentTarget.files?.[0]);
                        event.currentTarget.value = "";
                      }} />
                  </label>
                  {variant.key === "mobile" && (
                    slide.mobile ? (
                      <Button variant="ghost" size="sm" type="button" disabled={busy} onClick={() => update(slide.id, { mobile: undefined })}>Use desktop image on mobile</Button>
                    ) : <p className="text-xs text-[var(--muted-foreground)]">Optional. Mobile uses the desktop image if no mobile image is uploaded.</p>
                  )}
                </div>
              );
            })}
          </div>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Image description
            <input value={slide.alt} maxLength={160} disabled={busy} placeholder="Describe what appears in the image" onChange={(event) => update(slide.id, { alt: event.target.value })}
              className="h-9 rounded border border-[var(--border)] px-3" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Banner headline (optional)
            <input value={slide.headline ?? ""} maxLength={55} disabled={busy}
              placeholder="Adds a headline over the artwork"
              onChange={(event) => update(slide.id, { headline: event.target.value || undefined })}
              className="h-9 rounded border border-[var(--border)] px-3" />
          </label>
        </section>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" disabled={busy || slides.length >= MAX_HERO_SLIDES}
          onClick={() => setSlides((old) => [...old, { id: crypto.randomUUID(), desktop: "", alt: "" }])}>Add slide</Button>
        <Button type="button" variant="primary" disabled={busy || slides.some((slide) => !slide.desktop || !slide.alt.trim() || (slide.headline !== undefined && !slide.headline.trim()))}
          onClick={publish}>Publish slides</Button>
        {busy && <span role="status" className="text-sm">Working…</span>}
        {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-[var(--destructive)]" : "text-sm"}>{feedback.message}</p>}
      </div>
    </div>
  );
}

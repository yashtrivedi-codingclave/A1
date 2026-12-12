"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type DragEvent } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle,
  ExternalLink,
  ImagePlus,
  Loader2,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HERO_DESKTOP_RATIO, HERO_MOBILE_RATIO, HOME_HERO_KEY, MAX_HERO_SLIDES, type HeroSlide } from "@/lib/home-hero";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";

type Variant = "desktop" | "mobile";
type PanelMessage = { kind: "error" | "warning"; text: string };

const MAX_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

const VARIANTS = {
  desktop: {
    title: "Computer & tablet image",
    shortTitle: "computer",
    size: "2040 × 480 px",
    shape: "wide banner",
    ratio: HERO_DESKTOP_RATIO,
    target: 17 / 4,
    required: true,
    Icon: Monitor,
  },
  mobile: {
    title: "Phone image",
    shortTitle: "phone",
    size: "960 × 1200 px",
    shape: "tall banner",
    ratio: HERO_MOBILE_RATIO,
    target: 4 / 5,
    required: false,
    Icon: Smartphone,
  },
} as const;

const STEPS = [
  { title: "Add a slide", text: "One slide = one banner image." },
  { title: "Upload images", text: "A computer image is required. Phone image is optional." },
  { title: "Publish", text: "Nothing goes live until you press Publish." },
];

function slideIssues(slide: HeroSlide): string[] {
  const issues: string[] = [];
  if (!slide.desktop) issues.push("Upload the computer image");
  if (!slide.alt.trim()) issues.push("Write an image description");
  if (slide.headline !== undefined && !slide.headline.trim()) issues.push("Fill in or clear the headline");
  return issues;
}

function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

function HeadlineOverlay({ variant, text }: { variant: Variant; text: string }) {
  // Mirrors the public homepage: gradient strip on phones, left-aligned text on computers.
  return variant === "mobile" ? (
    <div
      className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#faf6ee] via-[#faf6ee]/95 to-transparent text-center"
      style={{ padding: "22cqw 5cqw 6cqw" }}
    >
      <p className="font-black uppercase leading-none tracking-tight text-[var(--navy-950)]" style={{ fontSize: "7.8cqw" }}>
        {text}
      </p>
    </div>
  ) : (
    <div className="absolute left-[10%] top-1/2 w-[43%] -translate-y-1/2 text-left">
      <p className="font-black uppercase leading-none tracking-tight text-[var(--navy-950)]" style={{ fontSize: "4.5cqw" }}>
        {text}
      </p>
    </div>
  );
}

function ImagePanel({
  variant,
  slide,
  uploading,
  message,
  onFile,
  onRemove,
}: {
  variant: Variant;
  slide: HeroSlide;
  uploading: boolean;
  message?: PanelMessage;
  onFile: (file: File) => void;
  onRemove?: () => void;
}) {
  const meta = VARIANTS[variant];
  const [dragging, setDragging] = useState(false);
  const own = slide[variant];
  const usesFallback = variant === "mobile" && !own && Boolean(slide.desktop);
  const src = own || (usesFallback ? slide.desktop : "");
  const inputId = `hero-${slide.id}-${variant}`;

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && !uploading) onFile(file);
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <meta.Icon size={16} aria-hidden /> {meta.title}
        </p>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
            meta.required ? "bg-red-50 text-[var(--accent)]" : "bg-[var(--muted)] text-[var(--muted-foreground)]",
          )}
        >
          {meta.required ? "Required" : "Optional"}
        </span>
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative block cursor-pointer overflow-hidden rounded-lg border-2 transition-colors focus-within:ring-2 focus-within:ring-[var(--ring)] focus-within:ring-offset-2",
          src ? "border-[var(--border)]" : "border-dashed border-[#b8c2cf] bg-[var(--muted)] hover:border-[var(--accent)]",
          dragging && "border-[var(--accent)] bg-red-50",
          uploading && "pointer-events-none",
        )}
      >
        <div className={cn("relative w-full", meta.ratio)} style={{ containerType: "inline-size" }}>
          {src ? (
            <>
              <Image
                src={src}
                alt={slide.alt || `${meta.shortTitle} preview`}
                fill
                sizes="(min-width: 1024px) 640px, 100vw"
                className={cn(
                  "object-cover",
                  variant === "desktop" && "object-[center_25%]",
                  usesFallback && "object-[89%_center]",
                  usesFallback && "opacity-90",
                )}
              />
              {slide.headline?.trim() && <HeadlineOverlay variant={variant} text={slide.headline} />}
              {usesFallback && (
                <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Auto-cropped from computer image
                </span>
              )}
              <span className="absolute inset-0 hidden items-center justify-center bg-black/55 text-sm font-semibold text-white group-hover:flex group-focus-within:flex">
                <ImagePlus size={18} className="mr-2" aria-hidden />
                {own ? "Click or drop to replace" : "Click or drop to upload a phone image"}
              </span>
            </>
          ) : (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3 text-center">
              <ImagePlus size={26} className="text-[var(--muted-foreground)]" aria-hidden />
              <span className="text-sm font-semibold text-[var(--foreground)]">Click to upload or drop an image</span>
              <span className="text-xs text-[var(--muted-foreground)]">{meta.size}</span>
            </span>
          )}
          {uploading && (
            <span role="status" className="absolute inset-0 flex items-center justify-center gap-2 bg-white/85 text-sm font-semibold">
              <Loader2 size={18} className="animate-spin" aria-hidden /> Uploading…
            </span>
          )}
        </div>
        <input
          id={inputId}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.avif"
          disabled={uploading}
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) onFile(file);
          }}
        />
      </label>

      <p className="text-xs text-[var(--muted-foreground)]">
        Best size: {meta.size} ({meta.shape}). JPEG, PNG, WebP or AVIF, up to 4 MB.
      </p>

      {variant === "mobile" && (
        own ? (
          <button
            type="button"
            onClick={onRemove}
            className="self-start text-xs font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
          >
            Remove phone image (use computer image instead)
          </button>
        ) : (
          <p className="text-xs text-[var(--muted-foreground)]">
            {slide.desktop
              ? "Skip this and phones will show the computer image, cropped as above."
              : "Skip this and phones will use the computer image."}
          </p>
        )
      )}

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={cn("flex items-start gap-1.5 text-xs font-medium", message.kind === "error" ? "text-[var(--destructive)]" : "text-amber-700")}
        >
          <AlertCircle size={14} className="mt-px shrink-0" aria-hidden /> {message.text}
        </p>
      )}
    </div>
  );
}

export function HeroEditor({ initialSlides }: { initialSlides: HeroSlide[] }) {
  const [slides, setSlides] = useState(initialSlides);
  const [saved, setSaved] = useState(initialSlides);
  const [uploading, setUploading] = useState<string[]>([]);
  const [messages, setMessages] = useState<Record<string, PanelMessage | undefined>>({});
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const dirty = useMemo(() => JSON.stringify(slides) !== JSON.stringify(saved), [slides, saved]);
  const issueCount = useMemo(() => slides.reduce((total, slide) => total + slideIssues(slide).length, 0), [slides]);
  const slidesNeedingFixes = useMemo(() => slides.filter((slide) => slideIssues(slide).length > 0).length, [slides]);
  const isUploading = uploading.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function update(id: string, change: Partial<HeroSlide>) {
    setSlides((current) => current.map((slide) => (slide.id === id ? { ...slide, ...change } : slide)));
    setFeedback(undefined);
  }

  function move(index: number, direction: -1 | 1) {
    setSlides((current) => {
      const next = current.slice();
      [next[index], next[index + direction]] = [next[index + direction], next[index]];
      return next;
    });
    setFeedback(undefined);
  }

  function setMessage(key: string, message?: PanelMessage) {
    setMessages((current) => ({ ...current, [key]: message }));
  }

  async function upload(id: string, variant: Variant, file: File) {
    const key = `${id}:${variant}`;
    setMessage(key, undefined);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setMessage(key, { kind: "error", text: "Use a JPEG, PNG, WebP or AVIF image." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage(key, { kind: "error", text: `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. Choose an image up to 4 MB.` });
      return;
    }

    setUploading((current) => [...current, key]);
    setFeedback(undefined);
    try {
      const size = await readImageSize(file);
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await response.json().catch(() => null);
      if (!response.ok || !isCloudinaryImageUrl(data?.asset?.url)) {
        throw new Error(data?.error ?? "Unable to upload this image.");
      }
      update(id, { [variant]: data.asset.url });

      const target = VARIANTS[variant].target;
      if (size && Math.abs(size.width / size.height - target) / target > 0.15) {
        setMessage(key, {
          kind: "warning",
          text: `Uploaded, but this image is ${size.width} × ${size.height} px. Edges will be cropped to fit a ${VARIANTS[variant].shape}. Check the preview.`,
        });
      }
    } catch (error) {
      setMessage(key, { kind: "error", text: error instanceof Error ? error.message : "Image upload failed." });
    } finally {
      setUploading((current) => current.filter((item) => item !== key));
    }
  }

  async function publish() {
    const normalized = slides.map((slide) => ({
      ...slide,
      alt: slide.alt.trim(),
      headline: slide.headline?.trim() || undefined,
    }));
    setPublishing(true);
    setFeedback(undefined);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [HOME_HERO_KEY]: JSON.stringify(normalized) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not publish slides.");
      setSlides(normalized);
      setSaved(normalized);
      setFeedback({ error: false, message: "Published. Your homepage banner is updated." });
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "Could not publish slides." });
    } finally {
      setPublishing(false);
    }
  }

  function addSlide() {
    setSlides((old) => [...old, { id: crypto.randomUUID(), desktop: "", alt: "" }]);
    setFeedback(undefined);
  }

  function discard() {
    if (!window.confirm("Discard all unsaved changes and go back to the published version?")) return;
    setSlides(saved);
    setMessages({});
    setConfirmRemove(null);
    setFeedback(undefined);
  }

  const publishBlocked = !dirty || issueCount > 0 || isUploading || publishing;

  let statusNode: React.ReactNode;
  if (feedback) {
    statusNode = (
      <p role={feedback.error ? "alert" : "status"} className={cn("flex items-center gap-2 text-sm font-medium", feedback.error ? "text-[var(--destructive)]" : "text-green-700")}>
        {feedback.error ? <AlertCircle size={16} aria-hidden /> : <CheckCircle size={16} aria-hidden />} {feedback.message}
      </p>
    );
  } else if (isUploading) {
    statusNode = <p className="flex items-center gap-2 text-sm font-medium"><Loader2 size={16} className="animate-spin" aria-hidden /> Uploading image…</p>;
  } else if (issueCount > 0) {
    statusNode = (
      <p className="flex items-center gap-2 text-sm font-medium text-amber-700">
        <AlertCircle size={16} aria-hidden /> {slidesNeedingFixes} slide{slidesNeedingFixes === 1 ? "" : "s"} still need{slidesNeedingFixes === 1 ? "s" : ""} attention. Fix them to publish.
      </p>
    );
  } else if (dirty) {
    statusNode = (
      <p className="flex items-center gap-2 text-sm font-medium text-amber-700">
        <span className="size-2 rounded-full bg-amber-500" aria-hidden />
        Unsaved changes. Press Publish to show them on the homepage.
        {slides.length === 0 && " (With no slides, the banner is hidden.)"}
      </p>
    );
  } else {
    statusNode = (
      <p className="flex items-center gap-2 text-sm font-medium text-green-700">
        <CheckCircle size={16} aria-hidden /> All changes are published.
      </p>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 pb-28">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-black">Homepage Hero</h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--muted-foreground)]">
              The big rotating banner at the top of your homepage. Visitors see each slide for a few seconds, in the order below.
            </p>
          </div>
          <Link
            href="/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-semibold hover:bg-[var(--muted)]"
          >
            View homepage <ExternalLink size={14} aria-hidden />
          </Link>
        </div>
        <ol className="grid gap-2 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-3 rounded-lg border border-[var(--border)] bg-white p-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--foreground)] text-xs font-bold text-white">{index + 1}</span>
              <span className="text-sm">
                <strong className="block font-semibold">{step.title}</strong>
                <span className="text-xs text-[var(--muted-foreground)]">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </header>

      {slides.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[#b8c2cf] bg-white px-4 py-12 text-center">
          <ImagePlus size={32} className="text-[var(--muted-foreground)]" aria-hidden />
          <div>
            <p className="font-semibold">No slides yet</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Add your first slide to show a banner on the homepage.</p>
          </div>
          <Button type="button" variant="primary" onClick={addSlide}>
            <Plus size={16} aria-hidden /> Add first slide
          </Button>
        </div>
      )}

      {slides.map((slide, index) => {
        const issues = slideIssues(slide);
        const ready = issues.length === 0;
        const isNew = !saved.some((item) => item.id === slide.id);
        return (
          <section key={slide.id} aria-label={`Slide ${index + 1}`} className="flex flex-col gap-5 rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full bg-[var(--foreground)] text-sm font-bold text-white">{index + 1}</span>
                <h2 className="font-bold">Slide {index + 1}</h2>
                {isNew && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">New</span>}
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                    ready ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700",
                  )}
                >
                  {ready ? <CheckCircle size={12} aria-hidden /> : <AlertCircle size={12} aria-hidden />}
                  {ready ? "Ready" : `${issues.length} to fix`}
                </span>
              </div>

              {confirmRemove === slide.id ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">Remove this slide?</span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setSlides((old) => old.filter((item) => item.id !== slide.id));
                      setConfirmRemove(null);
                    }}
                  >
                    Yes, remove
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setConfirmRemove(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Button type="button" variant="outline" size="icon" aria-label={`Move slide ${index + 1} earlier`} title="Move earlier" disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp size={16} aria-hidden />
                  </Button>
                  <Button type="button" variant="outline" size="icon" aria-label={`Move slide ${index + 1} later`} title="Move later" disabled={index === slides.length - 1} onClick={() => move(index, 1)}>
                    <ArrowDown size={16} aria-hidden />
                  </Button>
                  <Button type="button" variant="outline" size="icon" aria-label={`Remove slide ${index + 1}`} title="Remove slide" onClick={() => setConfirmRemove(slide.id)}>
                    <Trash2 size={16} aria-hidden />
                  </Button>
                </div>
              )}
            </div>

            {!ready && (
              <ul className="list-disc rounded-lg bg-amber-50 py-2 pl-8 pr-3 text-xs font-medium text-amber-800">
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            )}

            <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_14rem]">
              {(["desktop", "mobile"] as const).map((variant) => (
                <ImagePanel
                  key={variant}
                  variant={variant}
                  slide={slide}
                  uploading={uploading.includes(`${slide.id}:${variant}`)}
                  message={messages[`${slide.id}:${variant}`]}
                  onFile={(file) => void upload(slide.id, variant, file)}
                  onRemove={() => {
                    update(slide.id, { mobile: undefined });
                    setMessage(`${slide.id}:mobile`, undefined);
                  }}
                />
              ))}
            </div>

            <div className="grid gap-4 border-t border-[var(--border)] pt-4 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-semibold">
                <span>
                  Image description <span className="text-[var(--accent)]">*</span>
                </span>
                <input
                  value={slide.alt}
                  maxLength={160}
                  placeholder="e.g. Shelves of discounted appliances"
                  onChange={(event) => update(slide.id, { alt: event.target.value })}
                  className="h-10 rounded-lg border border-[var(--border)] px-3 text-sm font-normal"
                />
                <span className="text-xs font-normal text-[var(--muted-foreground)]">Short sentence for screen readers and search engines. Not shown on the banner.</span>
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">
                <span>
                  Headline on banner <span className="font-normal text-[var(--muted-foreground)]">(optional)</span>
                </span>
                <input
                  value={slide.headline ?? ""}
                  maxLength={55}
                  placeholder="e.g. Mega clearance sale"
                  onChange={(event) => update(slide.id, { headline: event.target.value || undefined })}
                  className="h-10 rounded-lg border border-[var(--border)] px-3 text-sm font-normal"
                />
                <span className="flex justify-between gap-2 text-xs font-normal text-[var(--muted-foreground)]">
                  <span>Leave empty if your image already has text. Shown in the preview above.</span>
                  <span className="shrink-0 tabular-nums">{(slide.headline ?? "").length}/55</span>
                </span>
              </label>
            </div>
          </section>
        );
      })}

      {slides.length > 0 && (
        <Button type="button" variant="outline" className="self-start" disabled={slides.length >= MAX_HERO_SLIDES} onClick={addSlide}>
          <Plus size={16} aria-hidden /> Add another slide
          <span className="text-xs font-normal text-[var(--muted-foreground)]">
            ({slides.length}/{MAX_HERO_SLIDES})
          </span>
        </Button>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,27,63,0.08)] backdrop-blur sm:px-6 lg:left-56">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">{statusNode}</div>
          <div className="flex items-center gap-2">
            {dirty && (
              <Button type="button" variant="ghost" disabled={publishing} onClick={discard}>
                Discard changes
              </Button>
            )}
            <Button type="button" variant="primary" disabled={publishBlocked} loading={publishing} loadingText="Publishing…" onClick={publish}>
              Publish changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

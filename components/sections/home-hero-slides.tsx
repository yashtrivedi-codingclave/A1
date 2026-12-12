"use client";

import { getImageProps } from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroSlide } from "@/lib/home-hero";

export function HomeHeroSlides({ slides }: { slides: HeroSlide[] }) {
  const [position, setPosition] = useState(0);
  if (!slides.length) return null;
  const index = position % slides.length;
  const slide = slides[index];
  const desktop = getImageProps({
    src: slide.desktop, alt: slide.alt, width: 1600, height: 900,
    sizes: "(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw",
  }).props;
  const mobile = getImageProps({
    src: slide.mobile ?? slide.desktop, alt: slide.alt, width: 1200, height: 900, sizes: "100vw",
  }).props;

  return (
    <section aria-label="Featured slides" className="min-w-0 lg:ml-8">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--navy-900)] lg:aspect-video">
        <picture>
          <source media="(min-width: 1024px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
          <img {...mobile} alt={slide.alt} className="absolute inset-0 size-full object-cover" loading={index === 0 ? "eager" : "lazy"} />
        </picture>
        {slides.length > 1 && (
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
            <button type="button" aria-label="Previous slide" onClick={() => setPosition((n) => (n + slides.length - 1) % slides.length)}
              className="grid size-10 place-items-center rounded-full bg-black/75 text-white">
              <ChevronLeft size={20} aria-hidden />
            </button>
            <p aria-live="polite" className="rounded-full bg-black/75 px-3 py-1 text-sm text-white">{index + 1} / {slides.length}</p>
            <button type="button" aria-label="Next slide" onClick={() => setPosition((n) => (n + 1) % slides.length)}
              className="grid size-10 place-items-center rounded-full bg-black/75 text-white">
              <ChevronRight size={20} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

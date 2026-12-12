"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HERO_MOBILE_RATIO, type HeroSlide } from "@/lib/home-hero";

function SlideArtwork({ slide, active, first }: { slide: HeroSlide; active: boolean; first: boolean }) {
  const desktop = getImageProps({
    src: slide.desktop, alt: slide.alt, width: 2040, height: 480, sizes: "100vw",
  }).props;
  const mobile = getImageProps({
    src: slide.mobile ?? slide.desktop, alt: slide.alt, width: 960, height: 1200, sizes: "100vw",
  }).props;

  return (
    <div inert={!active} aria-hidden={!active}
      className={`absolute inset-0 z-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <picture>
        <source media="(min-width: 1024px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
        <img {...mobile} alt={slide.alt} className="absolute inset-0 size-full object-cover" loading="eager" fetchPriority={first ? "high" : "low"} />
      </picture>
      {slide.headline && (
        <div className="absolute inset-x-12 top-1/2 -translate-y-1/2 text-center lg:inset-x-[35%] lg:top-[47%]">
          <h2 className="font-display text-[clamp(1.65rem,3.25vw,4rem)] font-black uppercase leading-[0.95] text-[#a93708]">
            {slide.headline}
          </h2>
          <Link href="/shop" className="mt-4 inline-flex min-h-10 items-center gap-1 rounded-sm bg-[#14202a] px-4 py-2 text-sm font-bold uppercase tracking-wide text-white hover:bg-black">
            Shop now <ChevronRight size={16} aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}

export function HomeHeroSlides({ slides }: { slides: HeroSlide[] }) {
  const [position, setPosition] = useState(0);
  if (!slides.length) return null;
  const index = position % slides.length;

  return (
    <section aria-label="Featured slides">
      <div className={`relative ${HERO_MOBILE_RATIO} overflow-hidden bg-[#faf5eb] lg:aspect-[17/4]`}>
        {slides.map((slide, i) => (
          <SlideArtwork key={slide.id} slide={slide} active={i === index} first={i === 0} />
        ))}
        {slides.length > 1 && (
          <>
            <button type="button" aria-label="Previous slide" onClick={() => setPosition((n) => (n + slides.length - 1) % slides.length)}
              className="absolute left-2 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/70 text-white hover:bg-black lg:left-6 lg:size-12">
              <ChevronLeft size={20} aria-hidden />
            </button>
            <button type="button" aria-label="Next slide" onClick={() => setPosition((n) => (n + 1) % slides.length)}
              className="absolute right-2 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/70 text-white hover:bg-black lg:right-6 lg:size-12">
              <ChevronRight size={20} aria-hidden />
            </button>
            <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center lg:bottom-4">
              <div className="pointer-events-auto flex rounded-full bg-black/65 px-2">
                {slides.map((item, i) => (
                  <button key={item.id} type="button" aria-label={`Go to slide ${i + 1}`}
                    aria-current={i === index ? "true" : undefined} onClick={() => setPosition(i)}
                    className="grid h-8 min-w-8 place-items-center">
                    <span aria-hidden className={i === index ? "h-2 w-4 rounded-full bg-white" : "size-2 rounded-full bg-white/60"} />
                  </button>
                ))}
              </div>
            </div>
            <p aria-live="polite" className="sr-only">Slide {index + 1} of {slides.length}</p>
          </>
        )}
      </div>
    </section>
  );
}

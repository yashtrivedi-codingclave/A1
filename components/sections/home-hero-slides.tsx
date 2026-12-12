"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { HERO_MOBILE_RATIO, type HeroSlide } from "@/lib/home-hero";

function SlideArtwork({ slide, active, first }: { slide: HeroSlide; active: boolean; first: boolean }) {
  const desktop = getImageProps({
    src: slide.desktop, alt: slide.alt, width: 2040, height: 480, sizes: "100vw",
  }).props;
  const mobile = getImageProps({
    src: slide.mobile ?? slide.desktop, alt: slide.alt, width: 960, height: 1200,
    sizes: slide.mobile ? "100vw" : "380vw",
  }).props;

  return (
    <div aria-hidden={!active}
      className={`absolute inset-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${active ? "opacity-100" : "opacity-0"}`}>
      <picture>
        <source media="(min-width: 1024px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
        <img {...mobile} alt={slide.alt} loading="eager" fetchPriority={first ? "high" : "low"}
          className={`absolute inset-0 size-full object-cover lg:object-[center_25%] ${slide.mobile ? "" : "object-[89%_center]"}`} />
      </picture>
      {slide.headline && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#faf6ee] via-[#faf6ee]/95 to-transparent px-5 pb-6 pt-12 text-center lg:inset-x-auto lg:bottom-auto lg:left-[10%] lg:top-1/2 lg:w-[43%] lg:-translate-y-1/2 lg:bg-none lg:p-0 lg:text-left">
          <h2 className="text-[clamp(1.9rem,4.5vw,5.5rem)] font-black uppercase leading-none tracking-tight text-[var(--navy-950)]">
            {slide.headline}
          </h2>
        </div>
      )}
    </div>
  );
}

export function HomeHeroSlides({ slides }: { slides: HeroSlide[] }) {
  const [position, setPosition] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;
  const index = position % count;

  useEffect(() => {
    if (paused || count < 2) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (!motion.matches && !document.hidden) setPosition((n) => (n + 1) % count);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [count, paused, position]);

  if (!count) return null;

  function move(direction: number) {
    setPosition((n) => (n + direction + count) % count);
  }

  return (
    <section aria-label="Featured slides" tabIndex={count > 1 ? 0 : undefined}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onMouseEnter={() => setPaused(true)} onMouseLeave={(event) => setPaused(event.currentTarget.matches(":focus-within"))}
      onKeyDown={(event) => {
        if (count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        const touch = event.changedTouches[0];
        if (!start || !touch || count < 2) return;
        const distance = touch.clientX - start.x;
        if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(touch.clientY - start.y)) move(distance < 0 ? 1 : -1);
      }}>
      <div className={`relative ${HERO_MOBILE_RATIO} touch-pan-y overflow-hidden bg-[#faf6ee] lg:aspect-[17/4]`}>
        {slides.map((slide, i) => (
          <SlideArtwork key={slide.id} slide={slide} active={i === index} first={i === 0} />
        ))}
      </div>
    </section>
  );
}

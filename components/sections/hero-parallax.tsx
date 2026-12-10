"use client";

import { useEffect, useRef } from "react";

export function HeroParallax({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    let current = 0;
    let target = 0;
    const LERP = 0.07;

    const onScroll = () => { target = window.scrollY; };

    const tick = () => {
      current += (target - current) * LERP;
      el.style.transform = `translateX(-${current * 0.45}px)`;
      el.style.opacity = String(Math.max(0, 1 - current / 420));
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} style={{ willChange: "transform, opacity" }}>
      {children}
    </div>
  );
}

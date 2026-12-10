"use client";

import { useEffect, useRef, useState } from "react";

const WORDS = ["Shop More.", "Spend Less.", "Save Plenty."];

export function SloganBanner() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="bg-[var(--navy-950)] py-10 sm:py-14 overflow-hidden"
      aria-label="Brand slogan"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap gap-x-4 gap-y-1 sm:gap-x-6">
          {WORDS.map((word, i) => (
            <span
              key={word}
              className="font-display font-black text-white leading-tight"
              style={{
                fontSize: "clamp(2rem, 6vw, 4.5rem)",
                opacity: visible ? 1 : 0,
                transform: visible ? "translateX(0)" : "translateX(-80px)",
                transition: `opacity 0.6s ease-out ${i * 120}ms, transform 0.6s cubic-bezier(0.22,1,0.36,1) ${i * 120}ms`,
              }}
            >
              {i === 2 ? (
                <span style={{ color: "var(--red-500)" }}>{word}</span>
              ) : (
                word
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

const WORDS = ["Shop More.", "Spend Less.", "Save Plenty."];

export function SloganBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 overflow-hidden">
      {WORDS.map((word, i) => (
        <span
          key={word}
          className="font-display font-black leading-tight text-white"
          style={{
            fontSize: "clamp(1.6rem, 4.5vw, 2.5rem)",
            opacity: visible ? 1 : 0,
            transform: visible ? "translateX(0)" : "translateX(-60px)",
            transition: `opacity 0.55s ease-out ${i * 110}ms, transform 0.55s cubic-bezier(0.22,1,0.36,1) ${i * 110}ms`,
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
  );
}

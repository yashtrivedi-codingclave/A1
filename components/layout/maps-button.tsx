"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";

export function MapsButton() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const check = () => {
      const footer = document.querySelector("footer");
      if (!footer) return;
      const rect = footer.getBoundingClientRect();
      // hide when footer top is within 120px of the bottom of the viewport
      setVisible(rect.top > window.innerHeight - 120);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check, { passive: true });
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  return (
    <a
      href="https://maps.google.com/?q=2807+Lower+Wetumpka+Rd,+Montgomery,+AL+36110"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Get directions on Google Maps"
      className="fixed bottom-24 right-4 z-50 lg:bottom-8 flex items-center gap-2 rounded-full bg-[var(--red-600)] px-4 py-3 text-sm font-bold text-white shadow-lg hover:bg-[var(--red-700)] transition-all duration-300"
      style={{ opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none", transform: visible ? "scale(1)" : "scale(0.85)" }}
    >
      <MapPin size={16} aria-hidden />
      <span className="hidden sm:inline">Get Directions</span>
    </a>
  );
}

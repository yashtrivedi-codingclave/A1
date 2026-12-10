"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { readWishlist, WISHLIST_EVENT, writeWishlist, type SavedProduct } from "@/lib/wishlist";

interface WishlistToggleProps {
  item: SavedProduct;
  className?: string;
  showLabel?: boolean;
}

export function WishlistToggle({ item, className, showLabel = false }: WishlistToggleProps) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(readWishlist().some((savedItem) => savedItem.id === item.id));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(WISHLIST_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(WISHLIST_EVENT, sync);
    };
  }, [item.id]);

  function toggle() {
    const items = readWishlist();
    const exists = items.some((savedItem) => savedItem.id === item.id);
    writeWishlist(exists ? items.filter((savedItem) => savedItem.id !== item.id) : [...items, item]);
    setSaved(!exists);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${item.title} from saved items` : `Save ${item.title}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 border border-[var(--border)] bg-white text-[var(--navy-900)] transition-colors hover:border-[var(--red-500)] hover:text-[var(--red-600)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--navy-500)]",
        showLabel ? "rounded-lg px-4 py-2.5 text-sm font-semibold" : "h-10 w-10 rounded-full shadow-md",
        saved && "text-[var(--red-600)] border-[var(--red-300)]",
        className,
      )}
    >
      <Heart size={showLabel ? 17 : 18} fill={saved ? "currentColor" : "none"} aria-hidden />
      {showLabel && (saved ? "Saved" : "Save for later")}
    </button>
  );
}

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface CategoryTileData {
  name: string;
  slug: string;
  image?: string | null;
  icon?: string;
  productCount?: number;
}

interface CategoryTileProps {
  category: CategoryTileData;
  className?: string;
}

export function CategoryTile({ category, className }: CategoryTileProps) {
  return (
    <Link
      href={`/shop?category=${category.slug}`}
      className={cn(
        "group relative flex flex-col items-center justify-center rounded-[var(--radius)] overflow-hidden aspect-square",
        "bg-[var(--navy-800)] hover:bg-[var(--navy-700)] transition-colors",
        className
      )}
    >
      {/* Background image */}
      {category.image && (
        <Image
          src={category.image}
          alt={category.name}
          fill
          sizes="(max-width:640px) 45vw, (max-width:1024px) 25vw, 20vw"
          className="object-cover opacity-30 group-hover:opacity-40 transition-opacity duration-300"
        />
      )}

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-2 p-4 text-center">
        <span className="text-3xl" aria-hidden>
          {iconFor(category.icon ?? category.slug)}
        </span>
        <span className="font-bold text-white text-sm leading-tight">
          {category.name}
        </span>
        {category.productCount != null && (
          <span className="text-white/60 text-xs">
            {category.productCount} items
          </span>
        )}
      </div>
    </Link>
  );
}

function iconFor(slug: string): string {
  const map: Record<string, string> = {
    "home-kitchen":    "🏠",
    "electronics":     "🔌",
    "appliances":      "🍳",
    "clothing":        "👕",
    "toys-kids":       "🧸",
    "beauty":          "✨",
    "tools":           "🔧",
    "furniture":       "🛋️",
    "seasonal":        "☀️",
    "bin-sales":       "📦",
    "clearance":       "🏷️",
    "storage":         "🗂️",
  };
  return map[slug] ?? "🛒";
}

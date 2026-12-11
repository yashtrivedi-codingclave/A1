import Link from "next/link";
import Image from "next/image";
import {
  Home, Zap, UtensilsCrossed, Gamepad2, Sparkles,
  Wrench, Sofa, Sun, Package, Tag, Archive, ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { cloudinarySrcOrNull } from "@/lib/storefront-images";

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
  const photoSrc = cloudinarySrcOrNull(category.image);
  const hasPhoto = Boolean(photoSrc);

  return (
    <Link
      href={`/shop?category=${category.slug}`}
      className={cn(
        "group relative flex flex-col items-end justify-end rounded-[var(--radius)] overflow-hidden aspect-square",
        hasPhoto ? "bg-[var(--navy-900)]" : "bg-[var(--navy-800)] hover:bg-[var(--navy-700)]",
        "transition-transform hover:scale-[1.02] duration-300",
        className
      )}
    >
      {/* Full-bleed photo */}
      {hasPhoto && (
        <Image
          src={photoSrc!}
          alt=""
          aria-hidden="true"
          fill
          sizes="(max-width:640px) 45vw, (max-width:1024px) 25vw, 20vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      )}

      {/* Gradient scrim */}
      <div className={cn(
        "absolute inset-0",
        hasPhoto
          ? "bg-gradient-to-t from-black/75 via-black/20 to-transparent"
          : "bg-transparent"
      )} />

      {/* Icon — centred, only when no photo */}
      {!hasPhoto && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {(() => { const Icon = iconFor(category.icon ?? category.slug); return <Icon size={36} className="text-white/80" aria-hidden />; })()}
        </div>
      )}

      {/* Label — always at bottom */}
      <div className="relative z-10 w-full px-3 pb-3 pt-8">
        <span className="font-bold text-white text-sm leading-tight drop-shadow-sm">
          {category.name}
        </span>
        {category.productCount != null && (
          <p className="text-white/70 text-xs mt-0.5">{category.productCount} items</p>
        )}
      </div>
    </Link>
  );
}

function iconFor(slug: string): LucideIcon {
  const map: Record<string, LucideIcon> = {
    "home-kitchen": Home,
    "electronics":  Zap,
    "appliances":   UtensilsCrossed,
    "toys-kids":    Gamepad2,
    "beauty":       Sparkles,
    "tools":        Wrench,
    "furniture":    Sofa,
    "seasonal":     Sun,
    "bin-sales":    Package,
    "clearance":    Tag,
    "storage":      Archive,
  };
  return map[slug] ?? ShoppingCart;
}

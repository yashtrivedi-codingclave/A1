import Link from "next/link";
import Image from "next/image";
import {
  Home, Zap, UtensilsCrossed, Gamepad2, Sparkles,
  Wrench, Sofa, Sun, Package, Tag, Archive, ShoppingCart,
  type LucideIcon,
} from "lucide-react";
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
      {/* Background image — only when a Cloudinary URL is set in DB */}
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
        {(() => { const Icon = iconFor(category.icon ?? category.slug); return <Icon size={32} className="text-white" aria-hidden />; })()}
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

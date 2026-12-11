import Link from "next/link";
import Image from "next/image";
import { cloudinarySrcOrNull, storefrontImages } from "@/lib/storefront-images";
import { PriceTag } from "@/components/brand/price-tag";
import { ConditionBadge } from "@/components/brand/condition-badge";
import { WishlistToggle } from "@/components/product/wishlist-toggle";
import { cn } from "@/lib/utils";
import type { SavedProduct } from "@/lib/wishlist";

type Decimal = { toNumber(): number; toString(): string };

export interface ProductCardData {
  id: string;
  slug: string;
  title: string;
  brand?: string | null;
  condition?: string | null;
  qty?: number | null;
  a1Price: Decimal | number;
  retailPrice?: Decimal | number | null;
  images?: { url: string; alt?: string | null }[];
  isNewArrival?: boolean;
  isClearance?: boolean;
  avgRating?: number | null;
  reviewCount?: number | null;
}

interface ProductCardProps {
  product: ProductCardData;
  className?: string;
  imagePriority?: boolean;
}

function asNumber(value: Decimal | number | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

function pct(retail: Decimal | number, a1: Decimal | number) {
  const r = asNumber(retail) ?? 0;
  const a = asNumber(a1) ?? 0;
  if (!r || r <= a) return null;
  return Math.round(((r - a) / r) * 100);
}

export function ProductCard({ product, className, imagePriority = false }: ProductCardProps) {
  const imgSrc = cloudinarySrcOrNull(product.images?.[0]?.url);
  const imgAlt = product.images?.[0]?.alt && product.images[0].alt !== product.title
    ? product.images[0].alt
    : "";
  const saving = product.retailPrice != null ? pct(product.retailPrice, product.a1Price) : null;
  const savedItem: SavedProduct = {
    id: product.id,
    slug: product.slug,
    title: product.title,
    a1Price: asNumber(product.a1Price) ?? 0,
    retailPrice: asNumber(product.retailPrice),
    brand: product.brand ?? null,
    condition: product.condition ?? null,
    qty: product.qty ?? undefined,
    isNewArrival: product.isNewArrival,
    isClearance: product.isClearance,
    images: product.images
      ?.map((image) => ({ url: cloudinarySrcOrNull(image.url), alt: image.alt ?? null }))
      .filter((image): image is { url: string; alt: string | null } => Boolean(image.url)) ?? [],
  };

  return (
    <article className={cn("relative", className)}>
      <Link
        href={`/shop/${product.slug}`}
        className={cn(
          "group flex h-full flex-col rounded-2xl bg-white border border-[var(--silver-200)] overflow-hidden",
          "hover:shadow-xl hover:shadow-black/8 hover:-translate-y-0.5 hover:border-[var(--navy-200)]",
          "transition-all duration-200",
        )}
      >
        <div className="relative aspect-[4/3] bg-[var(--silver-100)] overflow-hidden">
          {imgSrc ? (
            <Image
              src={imgSrc}
              alt={imgAlt}
              fill
              sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
              loading={imagePriority ? "eager" : "lazy"}
              fetchPriority={imagePriority ? "high" : "auto"}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Image src={storefrontImages.placeholder} alt="" width={64} height={64} unoptimized className="w-16 h-16 opacity-30" />
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
            {product.isNewArrival && (
              <span className="rounded-md bg-[var(--navy-900)] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
                New
              </span>
            )}
            {product.isClearance && (
              <span className="rounded-md bg-[var(--red-600)] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
                Clearance
              </span>
            )}
            {product.qty === 0 && (
              <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
                Out of stock
              </span>
            )}
            {product.qty != null && product.qty > 0 && product.qty <= 5 && (
              <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
                Only {product.qty} left
              </span>
            )}
          </div>

          {saving != null && saving > 0 && (
            <span className="absolute top-2.5 right-14 rounded-lg bg-[var(--red-600)] px-2.5 py-1 text-[11px] font-black text-white shadow-md leading-none">
              SAVE {saving}%
            </span>
          )}
        </div>

        <div className="flex flex-col flex-1 p-3.5 gap-2">
          {product.brand && (
            <span className="text-[10px] font-black uppercase tracking-[0.12em] text-[var(--silver-500)]">
              {product.brand}
            </span>
          )}
          <h3 className="text-sm font-semibold text-[var(--navy-900)] line-clamp-2 leading-snug group-hover:text-[var(--red-600)] transition-colors">
            {product.title}
          </h3>
          {product.avgRating != null && product.reviewCount != null && product.reviewCount > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-amber-400 text-xs leading-none">{"★".repeat(Math.round(product.avgRating))}{"☆".repeat(5 - Math.round(product.avgRating))}</span>
              <span className="text-[10px] text-[var(--silver-500)]">({product.reviewCount})</span>
            </div>
          )}
          <ConditionBadge condition={product.condition} />
        </div>

        <div className="px-3.5 pb-3.5 pt-1 border-t border-[var(--silver-100)] mt-auto">
          <PriceTag a1Price={product.a1Price} retailPrice={product.retailPrice} size="sm" layout="inline" />
        </div>
      </Link>
      <WishlistToggle item={savedItem} className="absolute right-2.5 top-2.5 z-10" />
    </article>
  );
}

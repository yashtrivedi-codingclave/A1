import Link from "next/link";
import Image from "next/image";
import { PriceTag } from "@/components/brand/price-tag";
import { ConditionBadge } from "@/components/brand/condition-badge";
import { cn } from "@/lib/utils";

type Decimal = { toNumber(): number; toString(): string };

export interface ProductCardData {
  id: string;
  slug: string;
  title: string;
  brand?: string | null;
  condition?: string | null;
  a1Price: Decimal | number;
  retailPrice?: Decimal | number | null;
  images?: { url: string; alt?: string | null }[];
  isNewArrival?: boolean;
  isClearance?: boolean;
}

interface ProductCardProps {
  product: ProductCardData;
  className?: string;
}

function pct(retail: Decimal | number, a1: Decimal | number) {
  const r = typeof retail === "number" ? retail : retail.toNumber();
  const a = typeof a1 === "number" ? a1 : a1.toNumber();
  if (!r || r <= a) return null;
  return Math.round(((r - a) / r) * 100);
}

export function ProductCard({ product, className }: ProductCardProps) {
  const imgSrc = product.images?.[0]?.url ?? null;
  const imgAlt = product.images?.[0]?.alt ?? product.title;
  const saving = product.retailPrice != null ? pct(product.retailPrice, product.a1Price) : null;

  return (
    <Link
      href={`/shop/${product.slug}`}
      className={cn(
        "group flex flex-col rounded-2xl bg-white border border-[var(--silver-200)] overflow-hidden",
        "hover:shadow-xl hover:shadow-black/8 hover:-translate-y-0.5 hover:border-[var(--navy-200)]",
        "transition-all duration-200",
        className
      )}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] bg-[var(--silver-100)] overflow-hidden">
        {imgSrc ? (
          <Image
            src={imgSrc}
            alt={imgAlt}
            fill
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <img src="/placeholder-product.svg" alt="" className="w-16 h-16 opacity-30" />
          </div>
        )}

        {/* Top-left badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {product.isNewArrival && (
            <span className="rounded-md bg-[var(--navy-900)] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
              New
            </span>
          )}
          {product.isClearance && (
            <span className="rounded-md bg-[var(--yellow-400)] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-[var(--navy-900)] shadow-sm">
              Clearance
            </span>
          )}
        </div>

        {/* Savings pill — top right */}
        {saving != null && saving > 0 && (
          <span className="absolute top-2.5 right-2.5 rounded-lg bg-[var(--red-600)] px-2.5 py-1 text-[11px] font-black text-white shadow-md leading-none">
            SAVE {saving}%
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-3.5 gap-2">
        {/* Brand */}
        {product.brand && (
          <span className="text-[10px] font-black uppercase tracking-[0.12em] text-[var(--silver-500)]">
            {product.brand}
          </span>
        )}

        {/* Title */}
        <h3 className="text-sm font-semibold text-[var(--navy-900)] line-clamp-2 leading-snug group-hover:text-[var(--red-600)] transition-colors">
          {product.title}
        </h3>

        {/* Condition */}
        <ConditionBadge condition={product.condition} />
      </div>

      {/* Price footer */}
      <div className="px-3.5 pb-3.5 pt-1 border-t border-[var(--silver-100)] mt-auto">
        <PriceTag
          a1Price={product.a1Price}
          retailPrice={product.retailPrice}
          size="sm"
          layout="inline"
        />
      </div>
    </Link>
  );
}

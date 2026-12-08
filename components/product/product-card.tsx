import Link from "next/link";
import Image from "next/image";
import { PriceTag } from "@/components/brand/price-tag";
import { SavingsBadge } from "@/components/brand/savings-badge";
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

export function ProductCard({ product, className }: ProductCardProps) {
  const imgSrc = product.images?.[0]?.url ?? `https://picsum.photos/seed/${product.slug}/400/400`;
  const imgAlt = product.images?.[0]?.alt ?? product.title;

  return (
    <Link
      href={`/shop/${product.slug}`}
      className={cn(
        "group flex flex-col rounded-[var(--radius)] bg-[var(--card)] border border-[var(--border)] overflow-hidden",
        "hover:shadow-[var(--shadow-md)] hover:border-[var(--navy-200)] transition-all duration-200",
        className
      )}
    >
      {/* Image */}
      <div className="relative aspect-square bg-[var(--silver-100)] overflow-hidden">
        <Image
          src={imgSrc}
          alt={imgAlt}
          fill
          sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Overlay badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.isNewArrival && (
            <span className="rounded bg-[var(--navy-900)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              New
            </span>
          )}
          {product.isClearance && (
            <span className="rounded bg-[var(--yellow-400)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[var(--navy-900)]">
              Clearance
            </span>
          )}
        </div>

        {product.retailPrice != null && (
          <div className="absolute top-2 right-2">
            <SavingsBadge retail={product.retailPrice} a1={product.a1Price} />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-1.5 p-3 flex-1">
        {product.brand && (
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
            {product.brand}
          </span>
        )}
        <h3 className="text-sm font-semibold text-[var(--foreground)] line-clamp-2 leading-snug group-hover:text-[var(--navy-700)]">
          {product.title}
        </h3>
        <ConditionBadge condition={product.condition} />
      </div>

      {/* Price footer */}
      <div className="px-3 pb-3">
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

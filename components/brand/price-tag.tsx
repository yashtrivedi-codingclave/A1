import { cn } from "@/lib/utils";
import { formatPrice, calcSavings } from "@/lib/utils";

interface PriceTagProps {
  a1Price: { toString(): string } | number;
  retailPrice?: { toString(): string } | number | null;
  size?: "sm" | "md" | "lg";
  layout?: "stacked" | "inline";
  className?: string;
}

const sizes = {
  sm: { a1: "text-xl",  retail: "text-xs", label: "text-[9px]" },
  md: { a1: "text-2xl", retail: "text-sm", label: "text-[10px]" },
  lg: { a1: "text-4xl", retail: "text-base", label: "text-xs" },
};

export function PriceTag({
  a1Price,
  retailPrice,
  size = "md",
  layout = "stacked",
  className,
}: PriceTagProps) {
  const s = sizes[size];
  const a1 = formatPrice(a1Price);
  const retail = retailPrice != null ? formatPrice(retailPrice) : null;
  const savings = retailPrice != null ? calcSavings(retailPrice, a1Price) : null;

  if (layout === "inline") {
    return (
      <div className={cn("flex flex-col gap-0.5", className)}>
        <span className={cn("font-black text-[var(--red-600)] leading-none", s.a1)} aria-label={`A1LB price: ${a1}`}>
          {a1}
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {retail && (
            <span className={cn("line-through text-[var(--muted-foreground)]", s.retail)} aria-label={`Retail: ${retail}`}>
              {retail}
            </span>
          )}
          {savings && savings.pct > 0 && (
            <span className="text-[var(--navy-600)] font-semibold text-[10px]">
              Save {savings.pct}%
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col", className)}>
      <span className={cn("text-[9px] font-bold uppercase tracking-widest text-[var(--muted-foreground)]", s.label)}>
        A1LB Price
      </span>
      <span className={cn("font-black text-[var(--red-600)] leading-none", s.a1)} aria-label={`A1LB price: ${a1}`}>
        {a1}
      </span>
      {retail && (
        <span className={cn("line-through text-[var(--muted-foreground)] mt-0.5", s.retail)} aria-label={`Retail: ${retail}`}>
          Retail: {retail}
        </span>
      )}
    </div>
  );
}

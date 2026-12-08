import { cn } from "@/lib/utils";
import { calcSavings } from "@/lib/utils";

interface SavingsBadgeProps {
  retail: { toString(): string } | number;
  a1: { toString(): string } | number;
  className?: string;
}

export function SavingsBadge({ retail, a1, className }: SavingsBadgeProps) {
  const { pct, amount } = calcSavings(retail, a1);
  if (pct <= 0) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded bg-[var(--yellow-400)] px-2 py-1 text-[11px] font-black uppercase tracking-wide text-[var(--navy-900)] leading-none",
        className
      )}
      aria-label={`Save ${pct}%`}
    >
      Save {pct}%
    </span>
  );
}

interface SavingsAmountBadgeProps {
  amount: number;
  className?: string;
}

export function SavingsAmountBadge({ amount, className }: SavingsAmountBadgeProps) {
  if (amount <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800",
        className
      )}
    >
      You save ${amount.toFixed(2)}
    </span>
  );
}

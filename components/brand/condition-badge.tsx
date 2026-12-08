import { cn } from "@/lib/utils";

const conditionMap: Record<
  string,
  { label: string; dot: string; className: string }
> = {
  // Human-readable (legacy / admin-entered)
  "New":          { label: "New",       dot: "bg-blue-400",   className: "bg-blue-50 text-blue-700 border border-blue-200" },
  "Like New":     { label: "Like New",  dot: "bg-teal-400",   className: "bg-teal-50 text-teal-700 border border-teal-200" },
  "Open Box":     { label: "Open Box",  dot: "bg-purple-400", className: "bg-purple-50 text-purple-700 border border-purple-200" },
  "Used - Good":  { label: "Good",      dot: "bg-amber-400",  className: "bg-amber-50 text-amber-700 border border-amber-200" },
  "Used - Fair":  { label: "Fair",      dot: "bg-orange-400", className: "bg-orange-50 text-orange-700 border border-orange-200" },
  "Parts/Repair": { label: "Parts",     dot: "bg-red-400",    className: "bg-red-50 text-red-700 border border-red-200" },
  // Raw CSV / DB enum values
  "NEW":          { label: "New",       dot: "bg-blue-400",   className: "bg-blue-50 text-blue-700 border border-blue-200" },
  "LIKE_NEW":     { label: "Like New",  dot: "bg-teal-400",   className: "bg-teal-50 text-teal-700 border border-teal-200" },
  "OPEN_BOX":     { label: "Open Box",  dot: "bg-purple-400", className: "bg-purple-50 text-purple-700 border border-purple-200" },
  "USED_GOOD":    { label: "Good",      dot: "bg-amber-400",  className: "bg-amber-50 text-amber-700 border border-amber-200" },
  "USED_FAIR":    { label: "Fair",      dot: "bg-orange-400", className: "bg-orange-50 text-orange-700 border border-orange-200" },
  "GOOD":         { label: "Good",      dot: "bg-amber-400",  className: "bg-amber-50 text-amber-700 border border-amber-200" },
  "FAIR":         { label: "Fair",      dot: "bg-orange-400", className: "bg-orange-50 text-orange-700 border border-orange-200" },
  "PARTS":        { label: "Parts",     dot: "bg-red-400",    className: "bg-red-50 text-red-700 border border-red-200" },
};

interface ConditionBadgeProps {
  condition: string | null | undefined;
  className?: string;
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  if (!condition) return null;
  const cfg = conditionMap[condition] ?? {
    label: condition.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
    dot: "bg-gray-400",
    className: "bg-gray-50 text-gray-600 border border-gray-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-none whitespace-nowrap",
        cfg.className,
        className
      )}
    >
      <span className={cn("inline-block h-1.5 w-1.5 rounded-full shrink-0", cfg.dot)} aria-hidden />
      {cfg.label}
    </span>
  );
}

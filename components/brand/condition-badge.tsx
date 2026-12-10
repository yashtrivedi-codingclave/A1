import { cn } from "@/lib/utils";

const conditionMap: Record<
  string,
  { label: string; dot: string; className: string }
> = {
  // Human-readable (legacy / admin-entered)
  "New":          { label: "New",       dot: "bg-[var(--navy-500)]",   className: "bg-[var(--navy-50)] text-[var(--navy-700)] border border-[var(--navy-200)]" },
  "Like New":     { label: "Like New",  dot: "bg-[var(--navy-400)]",   className: "bg-[var(--navy-50)] text-[var(--navy-700)] border border-[var(--navy-200)]" },
  "Open Box":     { label: "Open Box",  dot: "bg-[var(--silver-500)]", className: "bg-[var(--silver-100)] text-[var(--silver-800)] border border-[var(--silver-300)]" },
  "Used - Good":  { label: "Good",      dot: "bg-[var(--silver-400)]", className: "bg-[var(--silver-100)] text-[var(--silver-800)] border border-[var(--silver-300)]" },
  "Used - Fair":  { label: "Fair",      dot: "bg-[var(--silver-400)]", className: "bg-[var(--silver-100)] text-[var(--silver-700)] border border-[var(--silver-300)]" },
  "Parts/Repair": { label: "Parts",     dot: "bg-[var(--red-500)]",    className: "bg-[var(--red-50)] text-[var(--red-700)] border border-[var(--red-200)]" },
  // Raw CSV / DB enum values
  "NEW":          { label: "New",       dot: "bg-[var(--navy-500)]",   className: "bg-[var(--navy-50)] text-[var(--navy-700)] border border-[var(--navy-200)]" },
  "LIKE_NEW":     { label: "Like New",  dot: "bg-[var(--navy-400)]",   className: "bg-[var(--navy-50)] text-[var(--navy-700)] border border-[var(--navy-200)]" },
  "OPEN_BOX":     { label: "Open Box",  dot: "bg-[var(--silver-500)]", className: "bg-[var(--silver-100)] text-[var(--silver-800)] border border-[var(--silver-300)]" },
  "USED_GOOD":    { label: "Good",      dot: "bg-[var(--silver-400)]", className: "bg-[var(--silver-100)] text-[var(--silver-800)] border border-[var(--silver-300)]" },
  "USED_FAIR":    { label: "Fair",      dot: "bg-[var(--silver-400)]", className: "bg-[var(--silver-100)] text-[var(--silver-700)] border border-[var(--silver-300)]" },
  "GOOD":         { label: "Good",      dot: "bg-[var(--silver-400)]", className: "bg-[var(--silver-100)] text-[var(--silver-800)] border border-[var(--silver-300)]" },
  "FAIR":         { label: "Fair",      dot: "bg-[var(--silver-400)]", className: "bg-[var(--silver-100)] text-[var(--silver-700)] border border-[var(--silver-300)]" },
  "PARTS":        { label: "Parts",     dot: "bg-[var(--red-500)]",    className: "bg-[var(--red-50)] text-[var(--red-700)] border border-[var(--red-200)]" },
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

import { cn } from "@/lib/utils";

const conditionMap: Record<
  string,
  { label: string; className: string }
> = {
  "New":          { label: "New",          className: "bg-blue-100 text-blue-800" },
  "Like New":     { label: "Like New",     className: "bg-teal-100 text-teal-800" },
  "Open Box":     { label: "Open Box",     className: "bg-purple-100 text-purple-800" },
  "Used - Good":  { label: "Good",         className: "bg-amber-100 text-amber-700" },
  "Used - Fair":  { label: "Fair",         className: "bg-orange-100 text-orange-700" },
  "Parts/Repair": { label: "Parts",        className: "bg-red-100 text-red-700" },
};

interface ConditionBadgeProps {
  condition: string | null | undefined;
  className?: string;
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  if (!condition) return null;
  const cfg = conditionMap[condition] ?? { label: condition, className: "bg-gray-100 text-gray-700" };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold leading-none whitespace-nowrap",
        cfg.className,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}

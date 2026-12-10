import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full font-semibold leading-none whitespace-nowrap",
  {
    variants: {
      variant: {
        default:    "bg-[var(--muted)] text-[var(--foreground)]",
        navy:       "bg-[var(--primary)] text-white",
        red:        "bg-[var(--accent)] text-white",
        yellow:     "bg-[var(--red-600)] text-white",
        outline:    "border border-[var(--border)] text-[var(--foreground)]",
        success:    "bg-[var(--navy-50)] text-[var(--navy-800)]",
        warning:    "bg-[var(--red-50)] text-[var(--red-700)]",
        destructive:"bg-[var(--red-100)] text-[var(--red-700)]",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        md: "px-3 py-1 text-xs",
        lg: "px-4 py-1.5 text-sm",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  }
);

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

import React from "react";

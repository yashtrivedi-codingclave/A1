import { cn } from "@/lib/utils";
import Link from "next/link";

interface LogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
}

const sizes = {
  sm: { a1: "text-2xl", text: "text-[10px]", gap: "gap-1" },
  md: { a1: "text-3xl", text: "text-xs",    gap: "gap-1.5" },
  lg: { a1: "text-4xl", text: "text-sm",    gap: "gap-2" },
};

export function Logo({ variant = "dark", size = "md", href = "/", className }: LogoProps) {
  const { a1, text, gap } = sizes[size];
  const isLight = variant === "light";

  const inner = (
    <span className={cn("flex items-center", gap, className)} aria-label="A1 Liquidation & Bargain Outlet">
      {/* A1 mark */}
      <span
        className={cn(
          "font-display font-black leading-none tracking-tight",
          a1,
          isLight ? "text-white" : "text-[var(--navy-900)]"
        )}
      >
        A1
      </span>

      {/* Red arc divider */}
      <span
        className="w-0.5 self-stretch rounded-full"
        style={{ background: "var(--red-600)" }}
        aria-hidden
      />

      {/* Text stack */}
      <span className={cn("flex flex-col leading-none", text)}>
        <span
          className={cn(
            "font-bold uppercase tracking-widest",
            isLight ? "text-white" : "text-[var(--navy-900)]"
          )}
        >
          Liquidation
        </span>
        <span
          className={cn(
            "font-normal uppercase tracking-widest",
            isLight ? "text-white/70" : "text-[var(--silver-600)]"
          )}
        >
          &amp; Bargain Outlet
        </span>
      </span>
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded">
      {inner}
    </Link>
  );
}

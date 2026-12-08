import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
}

const sizes = {
  sm: { width: 120, height: 40 },
  md: { width: 160, height: 54 },
  lg: { width: 220, height: 74 },
};

export function Logo({ size = "md", href = "/", className }: LogoProps) {
  const { width, height } = sizes[size];

  const inner = (
    <Image
      src="/logo.jpg"
      alt="A1 Liquidation & Bargain Outlet"
      width={width}
      height={height}
      className={cn("object-contain", className)}
      priority
    />
  );

  if (!href) return inner;
  return (
    <Link href={href} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded">
      {inner}
    </Link>
  );
}

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { isCloudinaryImageUrl, resolveBrandLogo } from "@/lib/storefront-images";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
  src?: string | null;
}

const sizes = {
  sm: { width: 110, height: 36 },
  md: { width: 150, height: 50 },
  lg: { width: 200, height: 68 },
};

export function Logo({ size = "md", href = "/", className, src }: LogoProps) {
  const { width, height } = sizes[size];
  const imgSrc = isCloudinaryImageUrl(src)
    ? src
    : resolveBrandLogo(process.env.NEXT_PUBLIC_LOGO_URL);

  const inner = (
    <Image
      src={imgSrc}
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

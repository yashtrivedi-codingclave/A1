import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const instant = false;
import { PriceTag } from "@/components/brand/price-tag";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { ConditionBadge } from "@/components/brand/condition-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, Package, AlertTriangle } from "lucide-react";
import { ReserveButton } from "@/components/product/reserve-button";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } }).catch(() => null);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.title,
    description: product.description ?? `${product.title} available at A1 Liquidation & Bargain Outlet, Montgomery AL.`,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;

  const product = await prisma.product
    .findUnique({
      where: { slug, deletedAt: null },
      include: {
        images: true,
        category: true,
      },
    })
    .catch(() => null);

  if (!product || product.status !== "ACTIVE") notFound();

  const images = product.images.length > 0 ? product.images : [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
        <Link href="/" className="hover:text-[var(--foreground)]">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[var(--foreground)]">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-[var(--foreground)]">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[var(--foreground)] line-clamp-1">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Images */}
        <div className="flex flex-col gap-3">
          <div className="relative aspect-square overflow-hidden rounded-[var(--radius-lg)] bg-[var(--silver-100)]">
            {images[0] ? (
              <Image
                src={images[0].url}
                alt={images[0].alt ?? product.title}
                fill
                sizes="(max-width:768px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <img src="/placeholder-product.svg" alt="" className="w-24 h-24 opacity-20" />
              </div>
            )}
            {product.isNewArrival && (
              <span className="absolute top-3 left-3 rounded bg-[var(--navy-900)] px-2 py-1 text-xs font-bold text-white uppercase">
                New Arrival
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.slice(1).map((img, i) => (
                <div key={i} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--silver-100)]">
                  <Image src={img.url} alt={img.alt ?? `${product.title} ${i + 2}`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-5">
          {product.brand && (
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--muted-foreground)]">
              {product.brand}
            </span>
          )}
          <h1 className="font-display text-2xl font-black leading-tight text-[var(--foreground)] sm:text-3xl">
            {product.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <ConditionBadge condition={product.condition} />
            {product.isClearance && <Badge variant="yellow">Clearance</Badge>}
            {product.qty && product.qty <= 3 && (
              <Badge variant="destructive">Only {product.qty} left!</Badge>
            )}
          </div>

          {/* Pricing */}
          <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--muted)] p-4">
            <PriceTag
              a1Price={product.a1Price}
              retailPrice={product.retailPrice}
              size="lg"
            />
            {product.retailPrice != null && (
              <SavingsBadge
                retail={product.retailPrice}
                a1={product.a1Price}
                className="mt-3"
              />
            )}
          </div>

          {/* Specs */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {product.model && (
              <>
                <dt className="text-[var(--muted-foreground)]">Model</dt>
                <dd className="font-medium">{product.model}</dd>
              </>
            )}
            {product.upc && (
              <>
                <dt className="text-[var(--muted-foreground)]">UPC</dt>
                <dd className="font-medium font-mono text-xs">{product.upc}</dd>
              </>
            )}
            {product.qty != null && (
              <>
                <dt className="text-[var(--muted-foreground)]">Qty in Stock</dt>
                <dd className="font-medium">{product.qty}</dd>
              </>
            )}
            {product.category && (
              <>
                <dt className="text-[var(--muted-foreground)]">Category</dt>
                <dd className="font-medium">{product.category.name}</dd>
              </>
            )}
          </dl>

          {product.description && (
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              {product.description}
            </p>
          )}

          {/* CTA */}
          <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4 flex flex-col gap-3">
            <ReserveButton
              productId={product.id}
              productTitle={product.title}
              isFeatured={product.isFeatured}
            />
            <Button variant="outline" size="md" asChild>
              <Link href="tel:3342397069">
                <Phone size={15} aria-hidden />
                Call Store for Availability
              </Link>
            </Button>
            <p className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <MapPin size={12} aria-hidden />
              2807 Lower Wetumpka Rd, Montgomery, AL 36110 · Pay in store on pickup
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-[var(--red-600)]/30 bg-[var(--red-600)]/5 px-3 py-2.5">
              <AlertTriangle size={13} className="shrink-0 text-[var(--red-600)]" aria-hidden />
              <p className="text-xs font-semibold text-[var(--red-600)]">
                No returns or exchanges · Exchanges on manager approval only
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

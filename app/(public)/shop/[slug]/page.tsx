import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { cloudinarySrcOrNull } from "@/lib/storefront-images";
import { getCachedProduct, getCachedRelatedProducts, getCachedProductReviews } from "@/lib/cached";
import { PriceTag } from "@/components/brand/price-tag";
import { SavingsBadge } from "@/components/brand/savings-badge";
import { ConditionBadge } from "@/components/brand/condition-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, Package, AlertTriangle } from "lucide-react";
import { ReserveButton } from "@/components/product/reserve-button";
import { ReviewForm } from "@/components/product/review-form";
import { WishlistToggle } from "@/components/product/wishlist-toggle";
import { ProductGallery } from "@/components/product/product-gallery";
import { ShareButton } from "@/components/product/share-button";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_URL, breadcrumbJsonLd, productJsonLd, truncate } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCachedProduct(slug);
  if (!product) return { title: "Product Not Found" };
  const price = `$${Number(product.a1Price).toFixed(2)}`;
  const desc = truncate(
    product.seoDesc ||
      product.description ||
      `Buy ${product.title} for ${price} at A1 Liquidation & Bargain Outlet in Montgomery, AL. Reserve online and pay in store.`,
  );
  const title = product.seoTitle || product.title;
  const imgUrl = cloudinarySrcOrNull(product.images[0]?.url) ?? undefined;
  return {
    title,
    description: desc,
    alternates: { canonical: `/shop/${product.slug}` },
    openGraph: {
      type: "website",
      url: `/shop/${product.slug}`,
      title,
      description: desc,
      ...(imgUrl && { images: [{ url: imgUrl, width: 800, height: 800, alt: product.title }] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      ...(imgUrl && { images: [imgUrl] }),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;

  const product = await getCachedProduct(slug);
  if (!product || product.status !== "ACTIVE") notFound();

  const [related, reviews] = await Promise.all([
    getCachedRelatedProducts(product.categoryId, product.id),
    getCachedProductReviews(product.id),
  ]);

  const images = [...new Map(product.images
    .filter((image) => cloudinarySrcOrNull(image.url))
    .map((image) => [image.url, image])).values()];
  const BASE = SITE_URL;

  const jsonLd = [
    productJsonLd({
      slug: product.slug,
      title: product.title,
      description: product.description,
      images: images.map((img) => img.url),
      sku: product.productCode,
      brand: product.brand,
      model: product.model,
      upc: product.upc,
      condition: product.condition,
      price: Number(product.a1Price),
      retailPrice: Number(product.retailPrice),
      qty: product.qty,
      category: product.category?.name,
      reviews,
    }),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
      ...(product.category ? [{ name: product.category.name, path: `/shop?category=${product.category.slug}` }] : []),
      { name: product.title, path: `/shop/${product.slug}` },
    ]),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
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
        <ProductGallery key={product.id} images={images.map(({ url, alt }) => ({ url, alt }))} title={product.title} isNewArrival={product.isNewArrival} />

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
            {product.qty <= 0 && <Badge variant="destructive">Out of stock</Badge>}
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
              availableQty={product.qty}
            />
            <WishlistToggle
              showLabel
              item={{
                id: product.id,
                slug: product.slug,
                title: product.title,
                a1Price: Number(product.a1Price),
                retailPrice: Number(product.retailPrice),
                brand: product.brand,
                condition: product.condition,
                qty: product.qty,
                isNewArrival: product.isNewArrival,
                isClearance: product.isClearance,
                images: product.images
                  .filter((img) => cloudinarySrcOrNull(img.url))
                  .map((img) => ({ url: img.url, alt: img.alt })),
              }}
            />
            <Button variant="outline" size="md" asChild>
              <Link href="tel:3342397069">
                <Phone size={15} aria-hidden />
                Call Store for Availability
              </Link>
            </Button>
            <ShareButton title={product.title} url={`${BASE}/shop/${product.slug}`} />
            <p className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <MapPin size={12} aria-hidden />
              2807 Lower Wetumpka Rd, Montgomery, AL 36110 · Pay in store on pickup
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-[var(--red-600)]/30 bg-[var(--red-600)]/5 px-3 py-2.5">
              <AlertTriangle size={13} className="shrink-0 text-[var(--red-600)]" aria-hidden />
              <p className="text-xs font-semibold text-[var(--red-600)]">
                No Returns.Exchange on Manager Approval Only
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-14 border-t border-[var(--border)] pt-10">
          <h2 className="font-display text-xl font-black mb-6">You May Also Like</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((r) => {
              const img = cloudinarySrcOrNull(r.images[0]?.url);
              return (
                <Link
                  key={r.id}
                  href={`/shop/${r.slug}`}
                  className="group flex flex-col rounded-[var(--radius-lg)] border border-[var(--silver-200)] bg-white overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div className="relative aspect-[4/3] bg-[var(--silver-100)] overflow-hidden">
                    {img ? (
                      <Image
                        src={img}
                        alt={r.title}
                        fill
                        sizes="(max-width:640px) 50vw, 25vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Package size={28} className="text-[var(--silver-400)]" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold line-clamp-2 leading-tight">{r.title}</p>
                    <p className="mt-1 text-sm font-bold text-[var(--navy-700)]">
                      ${Number(r.a1Price).toFixed(2)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Product reviews */}
      <div className="mt-14 border-t border-[var(--border)] pt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Approved reviews list */}
        <div>
          <h2 className="font-display text-xl font-black mb-6">
            Product Reviews {reviews.length > 0 && <span className="text-[var(--muted-foreground)] font-normal text-base">({reviews.length})</span>}
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No reviews yet — be the first!</p>
          ) : (
            <div className="flex flex-col gap-5">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="flex">
                      {[1,2,3,4,5].map((s) => (
                        <span key={s} className={s <= r.rating ? "text-amber-400" : "text-[var(--silver-300)]"}>★</span>
                      ))}
                    </div>
                    <span className="text-sm font-semibold">{r.author}</span>
                    <span className="text-xs text-[var(--muted-foreground)] ml-auto">
                      {r.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--foreground)] leading-relaxed">{r.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit review form */}
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--muted)] p-6">
          <ReviewForm productId={product.id} />
        </div>
      </div>
    </div>
    </>
  );
}

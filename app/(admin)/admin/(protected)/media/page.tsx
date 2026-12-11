import { prisma } from "@/lib/prisma";
import Image from "next/image";
import Link from "next/link";
import { MediaUpload } from "./media-upload";
import { BulkProductPhotoUpload } from "./bulk-product-photo-upload";
import { cloudinarySrcOrNull } from "@/lib/storefront-images";

export const instant = false;

export default async function AdminMediaPage() {
  const [uploads, productImages, missingCount] = await Promise.all([
    prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.productImage.findMany({
      where: { product: { deletedAt: null } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      select: {
        id: true, url: true, alt: true,
        product: { select: { id: true, title: true } },
      },
    }),
    prisma.product.count({ where: { status: "ACTIVE", deletedAt: null, images: { none: {} } } }),
  ]);
  const productUrls = new Set(productImages.map(({ url }) => url));
  const assets = [
    ...uploads.filter(({ url }) => !productUrls.has(url)).map((upload) => ({
      ...upload,
      productId: null,
    })),
    ...productImages.map(({ id, url, alt, product }) => ({
      id, url, alt, filename: product.title, mimeType: "image/*", productId: product.id,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display font-black text-2xl">Media</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{assets.length} asset{assets.length !== 1 ? "s" : ""}</p>
      </div>

      <BulkProductPhotoUpload missingCount={missingCount} />
      <MediaUpload />

      {assets.length === 0 ? (
        <p className="py-12 text-center text-[var(--muted-foreground)]">
          No media yet — upload your first file above.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {assets.map((a) => (
            <div
              key={a.id}
              className="group relative aspect-square overflow-hidden rounded-[var(--radius-sm)] bg-[var(--muted)] border border-[var(--border)]"
              title={a.filename}
            >
              {a.mimeType.startsWith("image/") && cloudinarySrcOrNull(a.url) ? (
                <Image
                  src={cloudinarySrcOrNull(a.url)!}
                  alt={a.alt ?? a.filename}
                  fill
                  className="object-cover"
                  sizes="150px"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <span className="text-xs text-[var(--muted-foreground)] font-mono uppercase">
                    {a.mimeType.split("/")[1]}
                  </span>
                </div>
              )}
              {/* Filename tooltip on hover */}
              <div className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-[9px] text-white truncate">{a.filename}</p>
              </div>
              {a.productId && (
                <Link href={`/admin/products/${a.productId}`} className="absolute inset-0">
                  <span className="sr-only">Edit {a.filename}</span>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

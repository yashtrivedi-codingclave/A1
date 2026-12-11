import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Star, Package, ExternalLink } from "lucide-react";
import { ReviewActions } from "./review-actions";
import { cloudinarySrc, storefrontImages } from "@/lib/storefront-images";

export const instant = false;

export default async function AdminReviewsPage() {
  const reviews = await prisma.review
    .findMany({
      orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
      include: {
        product: {
          select: {
            productCode: true,
            title: true,
            slug: true,
            images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
    })
    .catch(() => []);

  const pending = reviews.filter((r) => !r.isApproved);
  const approved = reviews.filter((r) => r.isApproved);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display font-black text-2xl">Product Reviews</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Customer reviews arrive as Pending and appear on the product page after approval.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pending.length > 0 && (
            <Badge variant="warning" size="sm">{pending.length} pending approval</Badge>
          )}
          <Badge variant="success" size="sm">{approved.length} live</Badge>
        </div>
      </div>

      {reviews.length === 0 ? (
        <p className="text-center py-10 text-[var(--muted-foreground)]">No reviews yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {reviews.map((r) => {
            const thumb = r.product?.images[0]?.url ?? null;
            return (
              <div
                key={r.id}
                className={`rounded-[var(--radius)] border bg-white p-4 flex flex-col gap-3 ${
                  !r.isApproved
                    ? "border-amber-300 shadow-sm"
                    : "border-[var(--border)]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {r.product && (
                      <Image
                        src={cloudinarySrc(thumb, storefrontImages.placeholder)}
                        alt={r.product.title}
                        width={44}
                        height={44}
                        unoptimized={!thumb}
                        className="size-11 shrink-0 rounded bg-[var(--muted)] object-cover border border-[var(--border)]"
                      />
                    )}
                    <div className="flex flex-col gap-1 min-w-0">
                      <p className="font-semibold">{r.author}</p>
                      <div className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={13}
                            fill={i < r.rating ? "currentColor" : "none"}
                            className={i < r.rating ? "text-amber-400" : "text-[var(--border)]"}
                          />
                        ))}
                      </div>
                      {r.product ? (
                        <Link
                          href={`/shop/${r.product.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--navy-600)] hover:underline mt-0.5 truncate"
                        >
                          <Package size={11} className="shrink-0" />
                          {r.product.productCode && (
                            <span className="rounded bg-[var(--muted)] px-1 py-0.5 font-mono text-[10px] font-semibold text-[var(--navy-800)] shrink-0">
                              {r.product.productCode}
                            </span>
                          )}
                          <span className="truncate">{r.product.title}</span>
                          <ExternalLink size={10} className="shrink-0" />
                        </Link>
                      ) : (
                        <span className="text-xs text-[var(--muted-foreground)]">Store review (no product)</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {r.isSample && <Badge variant="outline" size="sm">Sample</Badge>}
                    <Badge variant={r.isApproved ? "success" : "warning"} size="sm">
                      {r.isApproved ? "Live" : "Pending"}
                    </Badge>
                  </div>
                </div>

                <p className="text-sm text-[var(--foreground)]">{r.body}</p>

                {r.source && (
                  <p className="text-xs text-[var(--muted-foreground)]">Source: {r.source}</p>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {new Date(r.createdAt).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                  <ReviewActions id={r.id} isApproved={r.isApproved} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

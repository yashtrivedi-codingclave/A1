import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Star, Package } from "lucide-react";
import { ReviewActions } from "./review-actions";
import Link from "next/link";

export const instant = false;

export default async function AdminReviewsPage() {
  const reviews = await prisma.review
    .findMany({
      orderBy: { createdAt: "desc" },
      include: { product: { select: { title: true, slug: true } } },
    })
    .catch(() => []);

  const pending = reviews.filter((r) => !r.isApproved && !r.isSample);
  const approved = reviews.filter((r) => r.isApproved);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-black text-2xl">Reviews</h1>
        {pending.length > 0 && (
          <Badge variant="warning" size="sm">{pending.length} pending approval</Badge>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="text-center py-10 text-[var(--muted-foreground)]">No reviews yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`rounded-[var(--radius)] border bg-white p-4 flex flex-col gap-3 ${
                !r.isApproved && !r.isSample
                  ? "border-amber-300 shadow-sm"
                  : "border-[var(--border)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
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
                  {r.product && (
                    <Link
                      href={`/shop/${r.product.slug}`}
                      target="_blank"
                      className="flex items-center gap-1 text-xs text-[var(--navy-600)] hover:underline mt-0.5"
                    >
                      <Package size={11} />
                      {r.product.title}
                    </Link>
                  )}
                  {!r.product && (
                    <span className="text-xs text-[var(--muted-foreground)]">Store review (no product)</span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {r.isSample && <Badge variant="outline" size="sm">Sample</Badge>}
                  <Badge variant={r.isApproved ? "success" : "warning"} size="sm">
                    {r.isApproved ? "Approved" : "Pending"}
                  </Badge>
                </div>
              </div>

              <p className="text-sm text-[var(--muted-foreground)]">{r.body}</p>

              {r.source && (
                <p className="text-xs text-[var(--muted-foreground)]">Source: {r.source}</p>
              )}

              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--muted-foreground)]">
                  {new Date(r.createdAt).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
                  })}
                </span>
                <ReviewActions id={r.id} isApproved={r.isApproved} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";
import { ReviewActions } from "./review-actions";

export const instant = false;

export default async function AdminReviewsPage() {
  const reviews = await prisma.review
    .findMany({ orderBy: { createdAt: "desc" } })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display font-black text-2xl">Reviews</h1>

      <div className="flex flex-col gap-4">
        {reviews.length === 0 ? (
          <p className="text-center py-10 text-[var(--muted-foreground)]">No reviews yet.</p>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.author}</p>
                  <div className="flex items-center gap-0.5 mt-0.5" aria-label={`${r.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={13}
                        fill={i < r.rating ? "currentColor" : "none"}
                        className={i < r.rating ? "text-[var(--red-500)]" : "text-[var(--border)]"}
                      />
                    ))}
                  </div>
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
              <ReviewActions id={r.id} isApproved={r.isApproved} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

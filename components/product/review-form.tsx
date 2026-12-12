"use client";

import { useState } from "react";
import { Star, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { useSubmitReviewMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ConsentCheckbox } from "@/components/legal/consent-checkbox";

interface ReviewFormProps {
  productId: string;
}

export function ReviewForm({ productId }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [submitReview, { isLoading: loading }] = useSubmitReviewMutation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setError("Please select a star rating.");
      toast.error("Please select a star rating.");
      return;
    }
    if (!consent) {
      setError("Please accept the policies to submit your review.");
      toast.error("Please accept the policies to submit your review.");
      return;
    }
    setError("");
    try {
      await submitReview({ author, rating, body, productId, consent: true }).unwrap();
      setDone(true);
      toast.success("Review submitted! It will appear after approval.");
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Network error. Please try again.");
      setError(msg);
      toast.error(msg);
    }
  }

  if (done) {
    return (
      <div className="rounded-[var(--radius)] border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800">
        <strong>Thank you for your review!</strong> It will appear after our team approves it.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h3 className="font-display text-lg font-bold">Leave a Review</h3>

      {/* Star picker */}
      <div>
        <p className="mb-1 text-sm font-medium">Your Rating <span className="text-[var(--red-600)]">*</span></p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="p-0.5 focus:outline-none"
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
            >
              <Star
                size={26}
                className={
                  star <= (hover || rating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-[var(--silver-300)]"
                }
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="review-author">
          Your Name <span className="text-[var(--red-600)]">*</span>
        </label>
        <input
          id="review-author"
          type="text"
          required
          minLength={2}
          maxLength={100}
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="John D."
          className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-600)]"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="review-body">
          Review <span className="text-[var(--red-600)]">*</span>
        </label>
        <textarea
          id="review-body"
          required
          minLength={10}
          maxLength={2000}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Tell others about your experience with this product…"
          className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-600)] resize-none"
        />
        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{body.length}/2000</p>
      </div>

      <ConsentCheckbox
        id="review-consent"
        checked={consent}
        onChange={(e) => setConsent(e.target.checked)}
        purpose="publish my review after moderation"
      />

      {error && (
        <p className="text-sm font-medium text-[var(--red-600)]">{error}</p>
      )}

      <Button type="submit" variant="primary" size="md" disabled={loading}>
        {loading ? <><Loader2 size={14} className="animate-spin" /> Submitting…</> : "Submit Review"}
      </Button>
      <p className="text-xs text-[var(--muted-foreground)]">Reviews are moderated and appear after approval.</p>
    </form>
  );
}

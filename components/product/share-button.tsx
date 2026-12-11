"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

interface Props {
  title: string;
  url: string;
}

export function ShareButton({ title, url }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // user cancelled — fall through to copy
      }
    }
    // Fallback: copy to clipboard
    await navigator.clipboard.writeText(url).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={handleShare}
      title="Share this product"
      aria-label="Share this product"
      className="flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm text-[var(--muted-foreground)] hover:border-[var(--navy-300)] hover:text-[var(--foreground)] transition-colors"
    >
      {copied ? (
        <><Check size={15} className="text-green-600" /> Copied</>
      ) : (
        <><Share2 size={15} /> Share</>
      )}
    </button>
  );
}

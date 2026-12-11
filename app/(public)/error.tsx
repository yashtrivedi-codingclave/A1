"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-black">Something went wrong</h1>
      <p className="mt-3 max-w-md text-[var(--muted-foreground)]">
        We hit a snag loading this page. Please try again or{" "}
        <a href="/contact" className="underline hover:text-[var(--foreground)]">contact us</a> if the problem persists.
      </p>
      <Button variant="primary" size="lg" className="mt-8" onClick={reset}>
        <RefreshCw size={16} aria-hidden /> Try Again
      </Button>
    </div>
  );
}

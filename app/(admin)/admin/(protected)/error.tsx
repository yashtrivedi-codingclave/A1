"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export default function AdminError({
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
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center px-4">
      <h2 className="font-display text-2xl font-black">Something went wrong</h2>
      <p className="text-[var(--muted-foreground)] max-w-sm">
        {error.message ?? "An unexpected error occurred loading this page."}
      </p>
      <Button variant="outline" onClick={reset}>
        <RefreshCw size={14} aria-hidden /> Retry
      </Button>
    </div>
  );
}

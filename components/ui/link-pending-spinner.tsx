"use client";

import { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function LinkPendingSpinner({ className, size = 13 }: { className?: string; size?: number }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 size={size} className={cn("animate-spin shrink-0 opacity-80", className)} aria-hidden />;
}


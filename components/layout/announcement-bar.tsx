"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface AnnouncementBarProps {
  text: string;
  link?: string | null;
  className?: string;
}

export function AnnouncementBar({ text, link, className }: AnnouncementBarProps) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const content = link ? (
    <Link href={link} className="underline underline-offset-2 hover:no-underline font-semibold">
      {text}
    </Link>
  ) : (
    <span>{text}</span>
  );

  return (
    <div
      className={cn(
        "relative flex items-center justify-center min-h-9 bg-[var(--accent)] px-10 py-2 text-center text-sm text-white",
        className
      )}
      role="banner"
    >
      <p className="leading-tight">{content}</p>
      <button
        onClick={() => setDismissed(true)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        aria-label="Dismiss announcement"
      >
        <X size={14} aria-hidden />
      </button>
    </div>
  );
}

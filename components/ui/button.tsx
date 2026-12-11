"use client";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--accent)] text-white hover:bg-[var(--red-700)] enabled:active:scale-[0.98]",
        navy:
          "bg-[var(--primary)] text-white hover:bg-[var(--navy-800)] enabled:active:scale-[0.98]",
        outline:
          "border-2 border-[var(--primary)] text-[var(--primary)] bg-transparent hover:bg-[var(--primary)] hover:text-white enabled:active:scale-[0.98]",
        ghost:
          "text-[var(--primary)] hover:bg-[var(--muted)] enabled:active:scale-[0.98]",
        link:
          "text-[var(--accent)] underline-offset-4 hover:underline p-0 h-auto",
        destructive:
          "bg-[var(--destructive)] text-white hover:opacity-90 enabled:active:scale-[0.98]",
      },
      size: {
        sm:  "h-9 px-4 text-sm",
        md:  "h-11 px-6 text-sm",
        lg:  "h-13 px-8 text-base",
        xl:  "h-15 px-10 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  loadingText?: string;
}

export function Button({
  className,
  variant,
  size,
  asChild,
  loading,
  loadingText,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  const isDisabled = disabled || loading;

  if (asChild) {
    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), className)}
        aria-disabled={isDisabled || undefined}
        {...props}
      >
        {children}
      </Comp>
    );
  }

  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && loadingText ? (
        <>
          <Loader2 size={14} className="animate-spin shrink-0" aria-hidden />
          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

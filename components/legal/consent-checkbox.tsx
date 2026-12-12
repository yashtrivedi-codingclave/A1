import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { BUSINESS, LEGAL_LINKS } from "@/lib/legal";

const linkClass = "font-semibold text-[var(--accent)] underline";

/**
 * Required consent checkbox shown on every public form. Works with react-hook-form
 * (`{...register("consent")}`) and with plain controlled state (`checked` + `onChange`).
 */
export function ConsentCheckbox({
  id,
  error,
  purpose = "contact me about this request",
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { error?: string; purpose?: string }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--accent)]"
          {...props}
        />
        <span>
          I have read and agree to the{" "}
          <Link href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className={linkClass}>Privacy Policy</Link>,{" "}
          <Link href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className={linkClass}>Terms &amp; Conditions</Link> and{" "}
          <Link href={LEGAL_LINKS.refund} target="_blank" rel="noopener" className={linkClass}>Refund &amp; Cancellation Policy</Link>,
          and I consent to {BUSINESS.name} storing my details to {purpose}. <span className="text-[var(--accent)]">*</span>
        </span>
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-[var(--destructive)]">
          {error}
        </p>
      )}
    </div>
  );
}

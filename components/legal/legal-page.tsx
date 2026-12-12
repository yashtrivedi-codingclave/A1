import Link from "next/link";
import { BUSINESS, LEGAL_LINKS, LEGAL_UPDATED } from "@/lib/legal";

const OTHER_POLICIES = [
  { href: LEGAL_LINKS.privacy, label: "Privacy Policy" },
  { href: LEGAL_LINKS.terms, label: "Terms & Conditions" },
  { href: LEGAL_LINKS.refund, label: "Refund & Cancellation Policy" },
  { href: LEGAL_LINKS.cookies, label: "Cookie Policy" },
];

export function LegalPage({
  title,
  current,
  intro,
  children,
}: {
  title: string;
  current: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white/40">Legal</p>
          <h1 className="font-display text-3xl font-black text-white sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-white/50">Last updated: {LEGAL_UPDATED}</p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <nav aria-label="Legal pages" className="mb-10 flex flex-wrap gap-2">
          {OTHER_POLICIES.map((policy) => (
            <Link
              key={policy.href}
              href={policy.href}
              aria-current={policy.href === current ? "page" : undefined}
              className={
                policy.href === current
                  ? "rounded-full bg-[var(--navy-900)] px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-[var(--border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]"
              }
            >
              {policy.label}
            </Link>
          ))}
        </nav>

        {intro && <p className="mb-10 text-sm leading-relaxed text-[var(--muted-foreground)]">{intro}</p>}

        <div className="space-y-10 text-[var(--foreground)]">
          {children}
          <LegalSection title="Contact Us">
            <p>If you have any questions about this policy, please contact us:</p>
            <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--muted)] p-5">
              <p className="font-semibold text-[var(--foreground)]">{BUSINESS.name}</p>
              <p>{BUSINESS.address}</p>
              <p>
                Email:{" "}
                <a href={`mailto:${BUSINESS.email}`} className="text-[var(--red-600)] underline">
                  {BUSINESS.email}
                </a>
              </p>
              <p>Phone: {BUSINESS.phone}</p>
            </div>
          </LegalSection>
        </div>
      </div>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-xl font-black text-[var(--navy-900)]">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)] [&_a]:font-semibold [&_a]:text-[var(--red-600)] [&_a]:underline [&_strong]:text-[var(--foreground)] [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | A1 Liquidation & Bargain Outlet",
  description: "Privacy Policy for A1 Liquidation & Bargain Outlet.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">Legal</p>
          <h1 className="font-display text-3xl font-black text-white sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-sm text-white/50">Last updated: December 2024</p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14 prose prose-neutral">
        <div className="space-y-10 text-[var(--foreground)]">

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">1. Information We Collect</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              When you visit our store or website, we may collect basic contact information such as your name, phone number, and email address — only when you voluntarily provide it (for example, when making a reservation or contacting us).
            </p>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed mt-3">
              Our website may also collect standard technical data such as browser type, pages visited, and time spent on the site through analytics tools.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">2. How We Use Your Information</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">We use the information we collect to:</p>
            <ul className="list-disc list-inside text-sm text-[var(--muted-foreground)] leading-relaxed space-y-1 mt-2">
              <li>Respond to your inquiries and reservation requests</li>
              <li>Provide in-store customer service</li>
              <li>Improve our website and store experience</li>
              <li>Send updates about store hours, inventory, or promotions (only if you opt in)</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">3. Sharing Your Information</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              We do not sell, rent, or share your personal information with third parties for marketing purposes. We may share information only as required by law or to operate our business (e.g., email service providers).
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">4. Data Security</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              We take reasonable steps to protect the information you provide. However, no method of electronic storage is 100% secure. We cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">5. Cookies</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Our website may use cookies to improve your browsing experience. You can disable cookies in your browser settings at any time.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">6. Your Rights</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              You may request to access, update, or delete any personal information we hold about you at any time by contacting us at{" "}
              <a href="mailto:info@a1liquadationusa.com" className="text-[var(--red-600)] underline">
                info@a1liquadationusa.com
              </a>.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">7. Changes to This Policy</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated date. Continued use of our website after changes are posted constitutes acceptance of those changes.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-black text-[var(--navy-900)] mb-3">8. Contact Us</h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              If you have any questions about this Privacy Policy, please contact us:
            </p>
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)] space-y-1">
              <p className="font-semibold text-[var(--foreground)]">A1 Liquidation &amp; Bargain Outlet</p>
              <p>2807 Lower Wetumpka Rd, Montgomery, AL 36110</p>
              <p>
                Email:{" "}
                <a href="mailto:info@a1liquadationusa.com" className="text-[var(--red-600)]">
                  info@a1liquadationusa.com
                </a>
              </p>
              <p>Phone: (334) 239-7069</p>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}

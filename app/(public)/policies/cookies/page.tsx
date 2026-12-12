import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/legal/cookie-settings-button";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { LEGAL_LINKS } from "@/lib/legal";

export const metadata: Metadata = {
  alternates: { canonical: "/policies/cookies" },
  title: "Cookie Policy | A1 Liquidation & Bargain Outlet",
  description: "How A1 Liquidation & Bargain Outlet uses cookies and how to manage your cookie preferences.",
};

const COOKIES = [
  { name: "a1_cookie_consent", category: "Necessary", purpose: "Remembers your cookie choices.", duration: "180 days" },
  { name: "authjs.* / next-auth.*", category: "Necessary", purpose: "Keeps administrators signed in. Not set for regular visitors.", duration: "Session" },
  { name: "_ga, _ga_*, _gid", category: "Analytics", purpose: "Google Analytics: counts visits and shows which pages are popular.", duration: "Up to 2 years" },
  { name: "Google Tag Manager", category: "Analytics", purpose: "Loads the measurement tags we configure.", duration: "Session" },
  { name: "_fbp, _fbc", category: "Marketing", purpose: "Meta Pixel: measures ad performance and builds audiences.", duration: "Up to 90 days" },
];

export default function CookiePolicyPage() {
  return (
    <LegalPage
      title="Cookie Policy"
      current={LEGAL_LINKS.cookies}
      intro="This page explains what cookies are, which ones we use and how you can accept, refuse or change your choice at any time."
    >
      <LegalSection title="1. What Are Cookies?">
        <p>
          Cookies are small text files stored on your device when you visit a website. They help the site work, remember your choices and, if you allow it, measure how the site is used.
        </p>
      </LegalSection>

      <LegalSection title="2. Your Choice">
        <p>
          When you first visit, we ask for your permission before setting any <strong>analytics</strong> or <strong>marketing</strong> cookies. Strictly necessary cookies are always on because the site cannot work without them. Analytics and marketing scripts do not load until you allow them.
        </p>
        <p>
          <CookieSettingsButton className="rounded-lg bg-[var(--navy-900)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            Change my cookie settings
          </CookieSettingsButton>
        </p>
        <p>If you withdraw consent, we remove the tracking cookies we can and stop loading those scripts. You can also delete cookies in your browser settings.</p>
      </LegalSection>

      <LegalSection title="3. Cookies We Use">
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-white">
          <table className="w-full min-w-[34rem] text-left text-xs">
            <thead className="bg-[var(--muted)] text-[var(--foreground)]">
              <tr>
                <th className="px-3 py-2 font-semibold">Name</th>
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Purpose</th>
                <th className="px-3 py-2 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((cookie) => (
                <tr key={cookie.name} className="border-t border-[var(--border)] align-top">
                  <td className="px-3 py-2 font-mono text-[var(--foreground)]">{cookie.name}</td>
                  <td className="px-3 py-2">{cookie.category}</td>
                  <td className="px-3 py-2">{cookie.purpose}</td>
                  <td className="px-3 py-2">{cookie.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>We also store items such as your wishlist in your browser&apos;s local storage. This stays on your device and is not sent to advertisers.</p>
      </LegalSection>

      <LegalSection title="4. Third Parties">
        <p>
          Analytics and marketing cookies are set by Google and Meta. They have their own privacy policies and may process data outside the United States. We only load them if you say yes.
        </p>
      </LegalSection>

      <LegalSection title="5. More Information">
        <p>
          Read how we handle personal data in our <Link href={LEGAL_LINKS.privacy}>Privacy Policy</Link>. We may update this Cookie Policy when we add or remove tools, and we will ask for your choice again if the categories change.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

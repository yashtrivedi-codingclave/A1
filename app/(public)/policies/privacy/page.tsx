import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/legal/cookie-settings-button";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { BUSINESS, LEGAL_LINKS } from "@/lib/legal";

export const metadata: Metadata = {
  alternates: { canonical: "/policies/privacy" },
  title: "Privacy Policy | A1 Liquidation & Bargain Outlet",
  description: "Privacy Policy for A1 Liquidation & Bargain Outlet.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      current={LEGAL_LINKS.privacy}
      intro={`This policy explains what personal information ${BUSINESS.name} collects through this website, why we collect it and the choices you have.`}
    >
      <LegalSection title="1. Information We Collect">
        <p>We collect information only when you choose to give it to us, for example when you:</p>
        <ul>
          <li>send a message through the contact form (name, email, phone, subject and message),</li>
          <li>reserve an item (name, email, phone and optional notes),</li>
          <li>join a pallet alert list (name, email and phone), or</li>
          <li>write a product review (name and review text).</li>
        </ul>
        <p>
          If you allow analytics or marketing cookies, we and our providers also collect technical data such as browser type, device, pages viewed and approximate location.
        </p>
      </LegalSection>

      <LegalSection title="2. Why We Use Your Information & Legal Basis">
        <ul>
          <li><strong>To respond to you and handle your reservation or request.</strong> You give this information and agree to us using it for that purpose when you tick the consent box on the form.</li>
          <li><strong>To send pallet or availability alerts</strong> you asked for.</li>
          <li><strong>To moderate and publish reviews.</strong></li>
          <li><strong>To improve the website</strong> through analytics, only if you accept analytics cookies.</li>
          <li><strong>To advertise and measure ads</strong>, only if you accept marketing cookies.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Consent">
        <p>
          Every form on this website asks you to confirm that you have read this Privacy Policy, our <Link href={LEGAL_LINKS.terms}>Terms &amp; Conditions</Link> and our <Link href={LEGAL_LINKS.refund}>Refund &amp; Cancellation Policy</Link>. We cannot process the form without that confirmation. You can withdraw your consent at any time by contacting us, and we will delete your information unless the law requires us to keep it.
        </p>
      </LegalSection>

      <LegalSection title="4. Sharing Your Information">
        <p>
          We do not sell or rent your personal information. We share it only with service providers who help us run the website and store (for example hosting, database, email delivery and, if you allow them, analytics and advertising tools) or when the law requires it.
        </p>
      </LegalSection>

      <LegalSection title="5. How Long We Keep It">
        <p>
          We keep enquiries, reservations and alert-list details only as long as needed for the purpose above or as required by law, and then delete or anonymise them.
        </p>
      </LegalSection>

      <LegalSection title="6. Cookies">
        <p>
          We use strictly necessary cookies to run the site. Analytics and marketing cookies are set only with your permission. See our <Link href={LEGAL_LINKS.cookies}>Cookie Policy</Link> for details.
        </p>
        <p>
          <CookieSettingsButton className="rounded-lg bg-[var(--navy-900)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            Change my cookie settings
          </CookieSettingsButton>
        </p>
      </LegalSection>

      <LegalSection title="7. Data Security">
        <p>
          We take reasonable steps to protect your information. However, no method of electronic transmission or storage is completely secure, so we cannot guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection title="8. Your Rights">
        <p>
          You may ask to access, correct or delete the personal information we hold about you, or to stop receiving alerts, by emailing <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>. Depending on where you live, you may have additional privacy rights, such as to know what we collect or to opt out of its sale or sharing. We do not sell your personal information.
        </p>
      </LegalSection>

      <LegalSection title="9. Children">
        <p>This website is not directed to children under 13 and we do not knowingly collect their personal information.</p>
      </LegalSection>

      <LegalSection title="10. Changes to This Policy">
        <p>
          We may update this Privacy Policy from time to time. Changes will be posted on this page with a new date. Continuing to use the website after a change means you accept the updated policy.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

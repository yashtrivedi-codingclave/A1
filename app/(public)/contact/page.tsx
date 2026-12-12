import type { Metadata } from "next";
import { ContactForm } from "./contact-form";
import { MapPin, Clock, Mail } from "lucide-react";
import { cacheLife } from "next/cache";
import { getCachedSetting } from "@/lib/cached";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact A1 Liquidation & Bargain Outlet in Montgomery, AL. Call (334) 239-7069, email us or send a message about products, pallets and store hours.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  "use cache";
  cacheLife("hours");
  const emailSetting = await getCachedSetting("email");
  const email = emailSetting?.value ?? "info@a1liquadationusa.com";

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h1 className="font-display text-4xl font-black text-white sm:text-5xl">Contact Us</h1>
          <p className="mt-3 text-white/70 text-lg">
            Have a question? We&apos;d love to hear from you.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Form */}
          <div>
            <h2 className="font-bold text-xl mb-6">Send Us a Message</h2>
            <ContactForm />
          </div>

          {/* Info */}
          <div className="flex flex-col gap-5">
            <h2 className="font-bold text-xl">Store Information</h2>
            {[
              {
                icon: MapPin,
                title: "Address",
                content: "2807 Lower Wetumpka Rd\nMontgomery, AL 36110",
              },
              {
                icon: Clock,
                title: "Hours",
                content: "Monday: Closed\nTue–Fri: 10:00 AM – 6:00 PM\nSaturday: 11:00 AM – 7:00 PM\nSunday: 11:00 AM – 5:00 PM",
              },
              {
                icon: Mail,
                title: "Email",
                content: email,
              },
            ].map(({ icon: Icon, title, content }) => (
              <div key={title} className="flex gap-4">
                <div className="shrink-0 rounded-lg bg-[var(--accent)]/10 p-2.5 h-fit">
                  <Icon size={18} className="text-[var(--accent)]" aria-hidden />
                </div>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  {title === "Email" ? (
                    <a
                      href={`mailto:${content}`}
                      className="text-sm text-[var(--accent)] hover:underline"
                    >
                      {content}
                    </a>
                  ) : (
                    <p className="text-sm text-[var(--muted-foreground)] whitespace-pre-line">{content}</p>
                  )}
                </div>
              </div>
            ))}

            <div className="mt-4 rounded-[var(--radius)] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
              <strong className="text-[var(--foreground)]">Please note:</strong> All items are sold
              as-is. We cannot hold items without payment. Inventory changes weekly.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

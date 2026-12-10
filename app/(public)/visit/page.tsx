import type { Metadata } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStoreStatus } from "@/lib/hours";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { MapPin, Clock, Phone, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Visit Us",
  description:
    "Find A1 Liquidation & Bargain Outlet at 2807 Lower Wetumpka Rd, Montgomery, AL 36110. Store hours and directions.",
};

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export default async function VisitPage() {
  await connection();
  const hoursRows = await prisma.businessHours
    .findMany({ orderBy: { dayOfWeek: "asc" } })
    .catch(() => []);
  const storeStatus = getStoreStatus(hoursRows);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-[var(--navy-900)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h1 className="font-display text-4xl font-black text-white sm:text-5xl">Visit Us</h1>
          <p className="mt-3 text-white/70 text-lg">We&apos;d love to see you in store!</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Store info */}
          <div className="flex flex-col gap-6">
            {/* Open/Closed status */}
            <div
              className={cn(
                "flex items-center gap-3 rounded-[var(--radius)] px-4 py-3 text-sm font-medium",
                storeStatus.open
                  ? "bg-[var(--navy-50)] border border-[var(--navy-200)] text-[var(--navy-800)]"
                  : "bg-[var(--red-50)] border border-[var(--red-200)] text-[var(--red-800)]"
              )}
            >
              <span
                className={cn(
                  "h-3 w-3 rounded-full",
                  storeStatus.open ? "bg-[var(--navy-500)]" : "bg-[var(--red-500)]"
                )}
                aria-hidden
              />
              {storeStatus.open ? (
                <span>
                  <strong>Open now</strong>
                  {` · Closes at ${storeStatus.closesAt}`}
                </span>
              ) : (
                <span>
                  <strong>Closed now</strong>
                  {storeStatus.nextOpen && ` · Opens ${storeStatus.nextOpen}`}
                </span>
              )}
            </div>

            {/* Address */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col gap-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <MapPin size={18} className="text-[var(--accent)]" aria-hidden />
                Address
              </h2>
              <address className="not-italic text-[var(--muted-foreground)]">
                2807 Lower Wetumpka Rd<br />
                Montgomery, AL 36110
              </address>
              <Button variant="primary" size="md" asChild>
                <a
                  href="https://maps.google.com/?q=2807+Lower+Wetumpka+Rd,+Montgomery,+AL+36110"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                  <ExternalLink size={14} aria-hidden />
                </a>
              </Button>
            </div>

            {/* Hours */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5">
              <h2 className="font-bold text-lg flex items-center gap-2 mb-4">
                <Clock size={18} className="text-[var(--accent)]" aria-hidden />
                Store Hours
              </h2>
              {hoursRows.length > 0 ? (
                <ul className="divide-y divide-[var(--border)]">
                  {hoursRows.map((h) => (
                    <li key={h.dayOfWeek} className="flex justify-between py-2 text-sm">
                      <span
                        className={cn(
                          "font-medium",
                          h.dayOfWeek === new Date().getDay() && "text-[var(--accent)]"
                        )}
                      >
                        {DAYS[h.dayOfWeek]}
                        {h.dayOfWeek === new Date().getDay() && " (Today)"}
                      </span>
                      <span className="text-[var(--muted-foreground)]">
                        {h.isClosed ? "Closed" : `${h.openTime} – ${h.closeTime}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  <li className="flex justify-between py-2 text-sm">
                    <span>Monday</span>
                    <span className="text-[var(--muted-foreground)]">Closed</span>
                  </li>
                  <li className="flex justify-between py-2 text-sm">
                    <span>Tuesday – Friday</span>
                    <span className="text-[var(--muted-foreground)]">10:00 AM – 6:00 PM</span>
                  </li>
                  <li className="flex justify-between py-2 text-sm">
                    <span>Saturday</span>
                    <span className="text-[var(--muted-foreground)]">11:00 AM – 7:00 PM</span>
                  </li>
                  <li className="flex justify-between py-2 text-sm">
                    <span>Sunday</span>
                    <span className="text-[var(--muted-foreground)]">11:00 AM – 5:00 PM</span>
                  </li>
                </ul>
              )}
              <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                * Hours may vary on holidays. Call ahead to confirm.
              </p>
            </div>

            {/* Contact */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col gap-3">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Phone size={18} className="text-[var(--accent)]" aria-hidden />
                Contact
              </h2>
              <Button variant="outline" size="md" asChild>
                <Link href="/contact">Send Us a Message</Link>
              </Button>
            </div>

            {/* Payment methods */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5">
              <h2 className="font-bold text-lg mb-3">Payment</h2>
              <p className="text-sm text-[var(--muted-foreground)]">
                All payments are processed <span className="font-semibold text-[var(--foreground)]">in-store only</span>. We accept cash, debit, and all major credit cards at the register.
              </p>
            </div>
          </div>

          {/* Map */}
          <div className="relative min-h-[400px] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] lg:min-h-0">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3368.1738419033045!2d-86.28897472435223!3d32.41450117381793!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMzLCsDI0JzUyLjIiTiA4NsKwMTcnMTEuMCJX!5e0!3m2!1sen!2sin!4v1796902208468!5m2!1sen!2sin"
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: "400px" }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="A1 Liquidation & Bargain Outlet location"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

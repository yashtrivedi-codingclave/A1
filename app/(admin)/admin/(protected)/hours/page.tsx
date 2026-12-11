import { prisma } from "@/lib/prisma";
import { HoursForm } from "./hours-form";

export const instant = false;

export default async function AdminHoursPage() {
  const hours = await prisma.businessHours.findMany({ orderBy: { dayOfWeek: "asc" } }).catch(() => []);
  const overrides = await prisma.holidayOverride.findMany({ orderBy: { date: "asc" } }).catch(() => []);

  // Fill all 7 days (some may not exist yet)
  const days = Array.from({ length: 7 }, (_, i) => {
    const existing = hours.find((h) => h.dayOfWeek === i);
    return existing
      ? { id: existing.id, dayOfWeek: existing.dayOfWeek, openTime: existing.openTime ?? "10:00", closeTime: existing.closeTime ?? "18:00", isClosed: existing.isClosed }
      : { id: null as null, dayOfWeek: i, openTime: "10:00", closeTime: "18:00", isClosed: false };
  });

  return (
    <div className="flex flex-col gap-8 max-w-2xl">
      <div>
        <h1 className="font-display font-black text-2xl">Business Hours</h1>
        <p className="text-sm text-[var(--muted-foreground)]">Set regular weekly hours and holiday overrides.</p>
      </div>
      <HoursForm days={days} overrides={overrides.map((o) => ({ ...o, date: o.date.toISOString().split("T")[0] }))} />
    </div>
  );
}

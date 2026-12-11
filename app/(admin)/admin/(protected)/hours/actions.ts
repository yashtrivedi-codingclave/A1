"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

interface DayInput {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export async function saveBusinessHours(days: DayInput[]) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await Promise.all(
    days.map((d) =>
      prisma.businessHours.upsert({
        where: { dayOfWeek: d.dayOfWeek },
        create: { dayOfWeek: d.dayOfWeek, openTime: d.openTime, closeTime: d.closeTime, isClosed: d.isClosed },
        update: { openTime: d.openTime, closeTime: d.closeTime, isClosed: d.isClosed },
      })
    )
  );

  revalidatePath("/admin/hours");
  revalidatePath("/visit");
  revalidatePath("/about");
  revalidatePath("/");
  return { ok: true };
}

export async function saveHolidayOverride(data: {
  date: string;
  label: string;
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.holidayOverride.create({
    data: {
      date: new Date(data.date),
      label: data.label || null,
      isClosed: data.isClosed,
      openTime: data.openTime || null,
      closeTime: data.closeTime || null,
    },
  });

  revalidatePath("/admin/hours");
  revalidatePath("/visit");
  return { ok: true };
}

export async function deleteHolidayOverride(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.holidayOverride.delete({ where: { id } });
  revalidatePath("/admin/hours");
  revalidatePath("/visit");
  return { ok: true };
}

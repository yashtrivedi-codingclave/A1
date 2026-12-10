"use server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createDeal(formData: FormData) {
  const title = (formData.get("title") as string).trim();
  const type = formData.get("type") as string;
  const startsAt = new Date(formData.get("startsAt") as string);
  const endsAt = new Date(formData.get("endsAt") as string);
  const description = (formData.get("description") as string)?.trim() || undefined;
  await prisma.deal.create({
    data: { title, type: type as "DEAL_OF_DAY" | "WEEKLY" | "WEEKEND" | "BUNDLE" | "LIMITED", startsAt, endsAt, description },
  });
  revalidatePath("/admin/deals");
}

export async function toggleDeal(id: string, isActive: boolean) {
  await prisma.deal.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin/deals");
}

export async function deleteDeal(id: string) {
  await prisma.deal.delete({ where: { id } });
  revalidatePath("/admin/deals");
}

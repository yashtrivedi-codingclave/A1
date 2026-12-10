"use server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

export async function createDeal(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const title = (formData.get("title") as string).trim();
  const type = formData.get("type") as string;
  const startsAt = new Date(formData.get("startsAt") as string);
  const endsAt = new Date(formData.get("endsAt") as string);
  const description = (formData.get("description") as string)?.trim() || undefined;
  const productIds = [...new Set(formData.getAll("productIds").filter((id): id is string => typeof id === "string" && id.length > 0))];
  await prisma.deal.create({
    data: {
      title,
      type: type as "DEAL_OF_DAY" | "WEEKLY" | "WEEKEND" | "BUNDLE" | "LIMITED",
      startsAt,
      endsAt,
      description,
      products: productIds.length
        ? { create: productIds.map((productId) => ({ product: { connect: { id: productId } } })) }
        : undefined,
    },
  });
  revalidatePath("/admin/deals");
  revalidatePath("/deals");
}

export async function toggleDeal(id: string, isActive: boolean) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await prisma.deal.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin/deals");
  revalidatePath("/deals");
}

export async function deleteDeal(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await prisma.deal.delete({ where: { id } });
  revalidatePath("/admin/deals");
  revalidatePath("/deals");
}

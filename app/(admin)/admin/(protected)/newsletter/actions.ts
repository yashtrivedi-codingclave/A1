"use server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
}

export async function setSubscriberActive(id: string, active: boolean) {
  await requireAdmin();
  await prisma.subscriber.update({
    where: { id },
    data: active ? { unsubscribedAt: null } : { unsubscribedAt: new Date() },
  });
  revalidatePath("/admin/newsletter");
}

export async function deleteSubscriber(id: string) {
  await requireAdmin();
  await prisma.subscriber.delete({ where: { id } });
  revalidatePath("/admin/newsletter");
}

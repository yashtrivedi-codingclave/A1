"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

export async function createPallet(data: {
  palletId: string;
  title: string;
  theme?: string;
  unitCount: number;
  totalRetail: number;
  a1Price: number;
  notes?: string;
  status: string;
}) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.pallet.create({
    data: {
      palletId: data.palletId,
      title: data.title,
      theme: data.theme || null,
      unitCount: data.unitCount,
      totalRetail: data.totalRetail,
      a1Price: data.a1Price,
      notes: data.notes || null,
      status: data.status as "AVAILABLE" | "RESERVED" | "SOLD",
    },
  });

  revalidatePath("/admin/pallets");
  revalidatePath("/pallets");
  return { ok: true };
}

export async function updatePalletStatus(id: string, status: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.pallet.update({
    where: { id },
    data: { status: status as "AVAILABLE" | "RESERVED" | "SOLD" },
  });

  revalidatePath("/admin/pallets");
  revalidatePath("/pallets");
  return { ok: true };
}

export async function deletePallet(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.pallet.delete({ where: { id } });
  revalidatePath("/admin/pallets");
  revalidatePath("/pallets");
  return { ok: true };
}

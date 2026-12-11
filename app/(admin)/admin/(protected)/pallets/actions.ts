"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath, updateTag } from "next/cache";

export interface PalletInput {
  palletId: string;
  title: string;
  theme?: string;
  unitCount: number;
  totalRetail: number;
  a1Price: number;
  notes?: string;
  status: string;
}

function revalidatePalletViews(id?: string) {
  updateTag("pallets");
  revalidatePath("/admin/pallets");
  if (id) revalidatePath(`/admin/pallets/${id}`);
  revalidatePath("/pallets");
  revalidatePath("/deals");
  revalidatePath("/");
}

export async function createPallet(data: PalletInput) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const palletId = data.palletId.trim();
  const title = data.title.trim();
  if (!palletId || !title) {
    return { error: "Pallet ID and Title are required." };
  }

  try {
    await prisma.pallet.create({
      data: {
        palletId,
        title,
        theme: data.theme?.trim() || null,
        unitCount: Math.max(0, Math.trunc(data.unitCount) || 0),
        totalRetail: Math.max(0, data.totalRetail || 0),
        a1Price: Math.max(0, data.a1Price || 0),
        notes: data.notes?.trim() || null,
        status: data.status as "AVAILABLE" | "RESERVED" | "SOLD",
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { error: `Pallet ID "${palletId}" already exists.` };
    }
    return { error: "Could not create pallet." };
  }

  revalidatePalletViews();
  return { ok: true };
}

export async function updatePallet(id: string, data: PalletInput) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const palletId = data.palletId.trim();
  const title = data.title.trim();
  if (!palletId || !title) {
    return { error: "Pallet ID and Title are required." };
  }

  try {
    await prisma.pallet.update({
      where: { id },
      data: {
        palletId,
        title,
        theme: data.theme?.trim() || null,
        unitCount: Math.max(0, Math.trunc(data.unitCount) || 0),
        totalRetail: Math.max(0, data.totalRetail || 0),
        a1Price: Math.max(0, data.a1Price || 0),
        notes: data.notes?.trim() || null,
        status: data.status as "AVAILABLE" | "RESERVED" | "SOLD",
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { error: `Pallet ID "${palletId}" already exists.` };
    }
    return { error: "Could not update pallet." };
  }

  revalidatePalletViews(id);
  return { ok: true };
}

export async function updatePalletStatus(id: string, status: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.pallet.update({
    where: { id },
    data: { status: status as "AVAILABLE" | "RESERVED" | "SOLD" },
  });

  revalidatePalletViews(id);
  return { ok: true };
}

export async function deletePallet(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await prisma.pallet.delete({ where: { id } });
  revalidatePalletViews(id);
  return { ok: true };
}

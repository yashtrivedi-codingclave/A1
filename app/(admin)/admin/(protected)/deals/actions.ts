"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath, updateTag } from "next/cache";

const VALID_DEAL_TYPES = ["DEAL_OF_DAY", "WEEKLY", "WEEKEND", "BUNDLE", "LIMITED", "CLEARANCE"] as const;
type ValidDealType = (typeof VALID_DEAL_TYPES)[number];

export interface DealProductInput {
  productId: string;
  dealPrice: number | null;
}

export interface DealWriteInput {
  title: string;
  type: string;
  startsAt: string;
  endsAt: string;
  description?: string;
  bannerText?: string;
  isActive?: boolean;
  items: DealProductInput[];
}

function revalidateDealsViews() {
  updateTag("deals");
  revalidatePath("/admin/deals");
  revalidatePath("/deals");
  revalidatePath("/");
}

function normalizeDealPayload(data: DealWriteInput) {
  const title = data.title.trim();
  if (!title) return { error: "Deal title is required." } as const;

  const type = VALID_DEAL_TYPES.includes(data.type as ValidDealType)
    ? (data.type as ValidDealType)
    : "WEEKLY";

  const startsAt = new Date(data.startsAt);
  const endsAt = new Date(data.endsAt);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return { error: "Enter valid start and end dates." } as const;
  }
  if (endsAt <= startsAt) {
    return { error: "End date must be after start date." } as const;
  }

  const deduped = new Map<string, number | null>();
  for (const item of data.items) {
    if (!item.productId) continue;
    const price = item.dealPrice != null && Number.isFinite(item.dealPrice) && item.dealPrice >= 0
      ? Math.round(item.dealPrice * 100) / 100
      : null;
    deduped.set(item.productId, price);
  }
  if (deduped.size === 0) {
    return { error: "Select at least one existing product for this deal." } as const;
  }

  return {
    title,
    type,
    startsAt,
    endsAt,
    description: data.description?.trim() || null,
    bannerText: data.bannerText?.trim() || null,
    isActive: data.isActive ?? true,
    items: Array.from(deduped.entries()).map(([productId, dealPrice]) => ({
      productId,
      dealPrice,
    })),
  } as const;
}

export async function createDeal(data: DealWriteInput) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = normalizeDealPayload(data);
  if ("error" in parsed) return { error: parsed.error };

  await prisma.deal.create({
    data: {
      title: parsed.title,
      type: parsed.type,
      startsAt: parsed.startsAt,
      endsAt: parsed.endsAt,
      description: parsed.description,
      bannerText: parsed.bannerText,
      isActive: parsed.isActive,
      products: {
        create: parsed.items.map(({ productId, dealPrice }) => ({
          product: { connect: { id: productId } },
          dealPrice,
        })),
      },
    },
  });

  revalidateDealsViews();
  return { ok: true };
}

export async function updateDeal(id: string, data: DealWriteInput) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = normalizeDealPayload(data);
  if ("error" in parsed) return { error: parsed.error };

  await prisma.$transaction(async (tx) => {
    await tx.dealProduct.deleteMany({ where: { dealId: id } });
    await tx.deal.update({
      where: { id },
      data: {
        title: parsed.title,
        type: parsed.type,
        startsAt: parsed.startsAt,
        endsAt: parsed.endsAt,
        description: parsed.description,
        bannerText: parsed.bannerText,
        isActive: parsed.isActive,
        products: {
          create: parsed.items.map(({ productId, dealPrice }) => ({
            product: { connect: { id: productId } },
            dealPrice,
          })),
        },
      },
    });
  });

  revalidateDealsViews();
  return { ok: true };
}

export async function toggleDeal(id: string, isActive: boolean) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await prisma.deal.update({ where: { id }, data: { isActive } });
  revalidateDealsViews();
}

export async function deleteDeal(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await prisma.deal.delete({ where: { id } });
  revalidateDealsViews();
}

"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

type FaqActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

const faqSchema = z.object({
  question: z.string().trim().min(2, "Enter a question.").max(240, "Question must be 240 characters or fewer."),
  answer: z.string().trim().min(2, "Enter an answer.").max(8000, "Answer must be 8,000 characters or fewer."),
  sortOrder: z.string().regex(/^\d{1,4}$/, "Order must be a whole number from 0 to 9999.").transform(Number),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});
const faqIdSchema = z.string().trim().min(1).max(64);

async function requireAdminAccess() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
}

function parseFaq(formData: FormData) {
  return faqSchema.safeParse({
    question: formData.get("question"),
    answer: formData.get("answer"),
    sortOrder: formData.get("sortOrder"),
    isActive: formData.get("isActive"),
  });
}

function invalidFaqState(message: string): FaqActionState {
  return { status: "error", message };
}

function revalidateFaqViews() {
  updateTag("faqs");
  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function createFaq(
  _previousState: FaqActionState,
  formData: FormData,
): Promise<FaqActionState> {
  await requireAdminAccess();
  const parsed = parseFaq(formData);
  if (!parsed.success) return invalidFaqState(parsed.error.issues[0]?.message ?? "Check the FAQ fields.");

  await prisma.fAQ.create({ data: parsed.data });
  revalidateFaqViews();
  return { status: "success", message: "FAQ added." };
}

export async function updateFaq(
  id: string,
  _previousState: FaqActionState,
  formData: FormData,
): Promise<FaqActionState> {
  await requireAdminAccess();
  const parsedId = faqIdSchema.safeParse(id);
  if (!parsedId.success) {
    return invalidFaqState("This FAQ could not be found. Refresh and try again.");
  }

  const parsed = parseFaq(formData);
  if (!parsed.success) return invalidFaqState(parsed.error.issues[0]?.message ?? "Check the FAQ fields.");

  const result = await prisma.fAQ.updateMany({ where: { id: parsedId.data }, data: parsed.data });
  if (result.count === 0) return invalidFaqState("This FAQ no longer exists. Refresh and try again.");

  revalidateFaqViews();
  return { status: "success", message: "FAQ updated." };
}

export async function deleteFaq(
  previousState: FaqActionState,
  formData: FormData,
): Promise<FaqActionState> {
  await requireAdminAccess();
  if (previousState.status === "success") return previousState;

  const parsedId = faqIdSchema.safeParse(formData.get("id"));
  if (!parsedId.success) {
    return invalidFaqState("This FAQ could not be found. Refresh and try again.");
  }

  const result = await prisma.fAQ.deleteMany({ where: { id: parsedId.data } });
  if (result.count === 0) return invalidFaqState("This FAQ no longer exists. Refresh and try again.");

  revalidateFaqViews();
  return { status: "success", message: "FAQ deleted." };
}

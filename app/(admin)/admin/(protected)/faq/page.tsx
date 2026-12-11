import { prisma } from "@/lib/prisma";
import { FaqManager } from "./faq-manager";

export const instant = false;

export default async function AdminFaqPage() {
  const faqs = await prisma.fAQ.findMany({
    select: { id: true, question: true, answer: true, sortOrder: true, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const nextSortOrder = Math.min(
    faqs.reduce((max, faq) => Math.max(max, faq.sortOrder), -1) + 1,
    9999,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-black">FAQs</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Manage the questions and answers shown on the public FAQ page.
        </p>
      </div>
      <FaqManager faqs={faqs} nextSortOrder={nextSortOrder} />
    </div>
  );
}

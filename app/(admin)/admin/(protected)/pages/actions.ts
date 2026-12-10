"use server";

import { auth } from "@/auth";
import { ABOUT_PAGE_TITLE } from "@/lib/about-content";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const schema = z.object({
  title: z.string().trim().min(2).max(160),
  intro: z.string().trim().max(1000),
  story: z.string().trim().max(8000),
  tagline: z.string().trim().max(300),
  teamHeading: z.string().trim().max(120),
  teamText: z.string().trim().max(4000),
  storeHours: z.string().trim().max(2000),
  address: z.string().trim().max(300),
  inventoryNote: z.string().trim().max(2000),
  seoTitle: z.string().trim().max(160),
  seoDesc: z.string().trim().max(320),
});

export async function saveAboutPage(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Please check the About page fields and try again.");

  const { title, seoTitle, seoDesc, ...content } = parsed.data;
  await prisma.page.upsert({
    where: { slug: "about" },
    create: {
      slug: "about",
      title: title || ABOUT_PAGE_TITLE,
      richText: JSON.stringify(content),
      seoTitle: seoTitle || null,
      seoDesc: seoDesc || null,
    },
    update: {
      title,
      richText: JSON.stringify(content),
      seoTitle: seoTitle || null,
      seoDesc: seoDesc || null,
    },
  });

  revalidatePath("/about");
  redirect("/admin/pages?saved=1");
}

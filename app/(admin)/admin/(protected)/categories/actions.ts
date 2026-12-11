"use server";
import { prisma } from "@/lib/prisma";
import { revalidatePath, updateTag } from "next/cache";

function toSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function revalidateCategoryViews() {
  updateTag("categories");
  revalidatePath("/admin/categories");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export async function createCategory(formData: FormData) {
  const name = (formData.get("name") as string).trim();
  if (!name) return;
  const slug = toSlug(name);
  const sortOrder = Number(formData.get("sortOrder") ?? 0);
  await prisma.category.create({ data: { name, slug, sortOrder } });
  revalidateCategoryViews();
}

export async function updateCategory(id: string, formData: FormData) {
  const name = (formData.get("name") as string).trim();
  const isActive = formData.get("isActive") === "true";
  const sortOrder = Number(formData.get("sortOrder") ?? 0);
  await prisma.category.update({
    where: { id },
    data: { name, slug: toSlug(name), isActive, sortOrder },
  });
  revalidateCategoryViews();
}

export async function deleteCategory(id: string) {
  await prisma.category.delete({ where: { id } }).catch(() => null);
  revalidateCategoryViews();
}

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { ProductForm } from "../product-form";

export const instant = false;

export default async function NewProductPage() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const categories = await prisma.category
    .findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display font-black text-2xl">Add Product</h1>
      <ProductForm categories={categories} />
    </div>
  );
}

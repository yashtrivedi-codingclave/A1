import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CategoryImageUpload } from "./category-image-upload";
import { CategoryRowActions } from "./category-row-actions";
import { CategoryCreateForm } from "./category-create-form";
import { Eye } from "lucide-react";
import Link from "next/link";

export const instant = false;

export default async function AdminCategoriesPage() {
  const categories = await prisma.category
    .findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="font-display font-black text-2xl">Categories</h1>
        <CategoryCreateForm />
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden sm:table-cell">Order</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Image</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden sm:table-cell">Slug</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden sm:table-cell">Products</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {categories.map((cat) => (
              <tr key={cat.id} className="hover:bg-[var(--muted)]/50">
                <td className="px-4 py-3 text-[var(--muted-foreground)] hidden sm:table-cell">{cat.sortOrder}</td>
                <td className="px-4 py-3">
                  <CategoryImageUpload
                    categoryId={cat.id}
                    currentImage={cat.image ?? null}
                  />
                </td>
                <td className="px-4 py-3 font-medium">{cat.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--muted-foreground)] hidden sm:table-cell">{cat.slug}</td>
                <td className="px-4 py-3 text-right hidden sm:table-cell">{cat._count.products}</td>
                <td className="px-4 py-3">
                  <Badge variant={cat.isActive ? "success" : "default"} size="sm">
                    {cat.isActive ? "Active" : "Inactive"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/shop?category=${cat.slug}`} target="_blank" aria-label={`View ${cat.name} on site`}>
                        <Eye size={14} aria-hidden />
                      </Link>
                    </Button>
                    <CategoryRowActions
                      id={cat.id}
                      name={cat.name}
                      sortOrder={cat.sortOrder}
                      isActive={cat.isActive}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { ProductForm } from "../product-form";
import { ProductDuplicateBtn } from "../product-duplicate-btn";

export const instant = false;

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { id } = await params;

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id, deletedAt: null },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    }).catch(() => null),
    prisma.category
      .findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } })
      .catch(() => []),
  ]);

  if (!product) notFound();

  const initialData = {
    productCode: product.productCode,
    title:       product.title,
    slug:        product.slug,
    description: product.description,
    categoryId:  product.categoryId,
    brand:       product.brand,
    condition:   product.condition,
    qty:         product.qty,
    retailPrice: product.retailPrice ? Number(product.retailPrice) : 0,
    a1Price:     Number(product.a1Price),
    status:      product.status,
    isFeatured:  product.isFeatured,
    isNewArrival:product.isNewArrival,
    isClearance: product.isClearance,
    images:      product.images.map((img) => ({ id: img.id, url: img.url, alt: img.alt })),
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-black text-2xl">Edit Product</h1>
            {product.productCode && (
              <span className="rounded bg-[var(--navy-900)] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                {product.productCode}
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">{product.title}</p>
        </div>
        <ProductDuplicateBtn productId={id} />
      </div>
      <ProductForm productId={id} initialData={initialData} categories={categories} />
    </div>
  );
}

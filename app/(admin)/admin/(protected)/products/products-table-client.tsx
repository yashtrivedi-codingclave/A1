"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConditionBadge } from "@/components/brand/condition-badge";
import { Eye, Edit, Loader2, Trash2 } from "lucide-react";
import { BulkActionsBar } from "./bulk-actions";
import { cloudinarySrc, storefrontImages } from "@/lib/storefront-images";
import { getApiErrorMessage } from "@/lib/api-error";
import { useGetAdminProductsQuery, useDeleteAdminProductMutation } from "@/lib/services/api";
import { toast } from "react-toastify";

interface Product {
  id: string;
  productCode: string | null;
  title: string;
  slug: string;
  brand: string | null;
  imageUrl: string | null;
  condition: string;
  a1Price: number;
  status: string;
  category: { name: string };
}

function ProductThumbnail({ url }: { url: string | null }) {
  return (
    <Image
      src={cloudinarySrc(url, storefrontImages.placeholder)}
      alt={url ? "" : "No product photo"}
      width={40}
      height={40}
      unoptimized={!url}
      className="size-10 shrink-0 rounded bg-[var(--muted)] object-contain"
    />
  );
}

function statusVariant(s: string): "success" | "warning" | "default" {
  if (s === "ACTIVE") return "success";
  if (s === "SOLD_OUT") return "warning";
  return "default";
}

export function ProductsTableClient({ products, page, q }: { products: Product[]; page: number; q?: string }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { data: cachedPage } = useGetAdminProductsQuery(
    { page, q },
    { refetchOnMountOrArgChange: false, refetchOnReconnect: true }
  );
  const [deleteProduct] = useDeleteAdminProductMutation();
  const rows = cachedPage?.products ?? products;

  async function handleDelete(product: Product) {
    if (!window.confirm(`Delete "${product.title}"? It will be removed from the storefront.`)) return;

    setDeletingId(product.id);
    try {
      await deleteProduct(product.id).unwrap();
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
      toast.success("Product deleted.");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "Could not delete product."));
    } finally {
      setDeletingId(null);
    }
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => prev.size === rows.length ? new Set() : new Set(rows.map((p) => p.id)));
  }

  const allSelected = selected.size === rows.length && rows.length > 0;

  return (
    <>
      {/* Mobile card view */}
      <div className="flex flex-col gap-3 sm:hidden">
        {rows.length === 0 ? (
          <p className="text-center py-10 text-[var(--muted-foreground)]">No products found</p>
        ) : rows.map((p) => (
          <div key={p.id} className={["rounded-[var(--radius)] border bg-white p-4 flex flex-col gap-2", selected.has(p.id) ? "border-[var(--navy-400)] bg-[var(--navy-50)]" : "border-[var(--border)]"].join(" ")}>
            <div className="flex items-start gap-3">
              <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)}
                className="mt-0.5 rounded border-[var(--border)] accent-[var(--navy-700)]" aria-label={`Select ${p.title}`} />
              <ProductThumbnail url={p.imageUrl} />
              <div className="flex-1 min-w-0">
                {p.productCode && (
                  <span className="mb-1 inline-block rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--navy-800)]">
                    {p.productCode}
                  </span>
                )}
                <p className="font-medium text-sm line-clamp-2">{p.title}</p>
                {p.brand && <p className="text-xs text-[var(--muted-foreground)]">{p.brand}</p>}
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{p.category.name}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={statusVariant(p.status)} size="sm">{p.status}</Badge>
                <ConditionBadge condition={p.condition as Parameters<typeof ConditionBadge>[0]["condition"]} />
              </div>
              <span className="font-mono font-bold text-sm">${(p.a1Price / 100).toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-1 justify-end">
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/shop/${p.slug}`} target="_blank" aria-label={`View ${p.title}`}><Eye size={14} /></Link>
              </Button>
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.title}`}><Edit size={14} /></Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={deletingId !== null}
                onClick={() => void handleDelete(p)}
                aria-label={`Delete ${p.title}`}
                className="min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 text-[var(--red-700)] hover:bg-red-50"
              >
                {deletingId === p.id ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={14} aria-hidden />}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="px-4 py-3 w-8">
                <input type="checkbox" checked={allSelected} onChange={toggleAll}
                  className="rounded border-[var(--border)] accent-[var(--navy-700)]" aria-label="Select all" />
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Code</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden md:table-cell">Category</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden sm:table-cell">Condition</th>
              <th className="text-right px-4 py-3 font-semibold text-[var(--muted-foreground)]">Price</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[var(--muted-foreground)]">No products found</td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr key={p.id} className={["hover:bg-[var(--muted)]/50 transition-colors", selected.has(p.id) ? "bg-[var(--navy-50)]" : ""].join(" ")}>
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)}
                      className="rounded border-[var(--border)] accent-[var(--navy-700)]" aria-label={`Select ${p.title}`} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {p.productCode ? (
                      <span className="inline-block rounded bg-[var(--muted)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--navy-800)]">
                        {p.productCode}
                      </span>
                    ) : (
                      <span className="text-xs text-[var(--muted-foreground)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumbnail url={p.imageUrl} />
                      <div className="min-w-0">
                        <div className="font-medium line-clamp-1">{p.title}</div>
                        {p.brand && <div className="text-xs text-[var(--muted-foreground)]">{p.brand}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)] hidden md:table-cell">{p.category.name}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <ConditionBadge condition={p.condition as Parameters<typeof ConditionBadge>[0]["condition"]} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold">
                    ${(p.a1Price / 100).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(p.status)} size="sm">{p.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/shop/${p.slug}`} target="_blank" aria-label={`View ${p.title} on site`}>
                          <Eye size={14} aria-hidden />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.title}`}>
                          <Edit size={14} aria-hidden />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={deletingId !== null}
                        onClick={() => void handleDelete(p)}
                        aria-label={`Delete ${p.title}`}
                        className="min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 text-[var(--red-700)] hover:bg-red-50"
                      >
                        {deletingId === p.id ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={14} aria-hidden />}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <BulkActionsBar ids={[...selected]} onDone={() => setSelected(new Set())} />
    </>
  );
}

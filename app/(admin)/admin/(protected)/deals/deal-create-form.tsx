"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Plus, Loader2, Search, X, Percent } from "lucide-react";
import { toast } from "react-toastify";
import { createDeal, updateDeal, type DealProductInput } from "./actions";

const DEAL_TYPES = ["DEAL_OF_DAY", "WEEKLY", "WEEKEND", "BUNDLE", "LIMITED", "CLEARANCE"] as const;

export interface DealProductOption {
  id: string;
  productCode: string | null;
  title: string;
  brand: string | null;
  a1Price: number;
  retailPrice: number;
}

export interface EditableDeal {
  id: string;
  title: string;
  type: string;
  startsAt: string;
  endsAt: string;
  description: string | null;
  bannerText: string | null;
  isActive: boolean;
  items: Array<{ productId: string; dealPrice: number | null }>;
}

function toLocalInput(isoOrDate: string | Date) {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

interface DealFormBodyProps {
  products: DealProductOption[];
  initialDeal?: EditableDeal;
  inModal?: boolean;
  onClose: () => void;
}

export function DealFormBody({ products, initialDeal, inModal = false, onClose }: DealFormBodyProps) {
  const isEdit = Boolean(initialDeal);
  const [now] = useState(() => new Date());
  const [title, setTitle] = useState(initialDeal?.title ?? "");
  const [type, setType] = useState(initialDeal?.type ?? "WEEKLY");
  const [startsAt, setStartsAt] = useState(
    initialDeal ? toLocalInput(initialDeal.startsAt) : toLocalInput(now)
  );
  const [endsAt, setEndsAt] = useState(
    initialDeal
      ? toLocalInput(initialDeal.endsAt)
      : toLocalInput(new Date(now.getTime() + 7 * 86400000))
  );
  const [description, setDescription] = useState(initialDeal?.description ?? "");
  const [bannerText, setBannerText] = useState(initialDeal?.bannerText ?? "");
  const [isActive, setIsActive] = useState(initialDeal?.isActive ?? true);

  const [selectedMap, setSelectedMap] = useState<Record<string, string>>(() => {
    if (!initialDeal) return {};
    return Object.fromEntries(
      initialDeal.items.map((item) => [
        item.productId,
        item.dealPrice != null ? String(item.dealPrice) : "",
      ])
    );
  });
  const [productQuery, setProductQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 60);
    return products
      .filter(
        (p) =>
          (p.productCode && p.productCode.toLowerCase().includes(q)) ||
          p.title.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q))
      )
      .slice(0, 60);
  }, [products, productQuery]);

  const selectedIds = Object.keys(selectedMap);

  function toggleProduct(id: string) {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (id in next) {
        delete next[id];
      } else {
        next[id] = "";
      }
      return next;
    });
    if (error) setError(null);
  }

  function applyPercentDiscount(pct: number) {
    if (selectedIds.length === 0) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      for (const id of Object.keys(next)) {
        const product = productById.get(id);
        if (!product) continue;
        const discounted = Math.max(0.01, product.a1Price * (1 - pct / 100));
        next[id] = discounted.toFixed(2);
      }
      return next;
    });
    toast.info(`Applied ${pct}% off to selected products`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (selectedIds.length === 0) {
      const msg = "Select at least one existing product to run this deal on.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const items: DealProductInput[] = selectedIds.map((productId) => {
      const raw = selectedMap[productId]?.trim();
      const parsed = raw ? Number(raw) : null;
      return {
        productId,
        dealPrice: parsed != null && Number.isFinite(parsed) && parsed >= 0 ? parsed : null,
      };
    });

    startTransition(async () => {
      try {
        const payload = {
          title,
          type,
          startsAt,
          endsAt,
          description,
          bannerText,
          isActive,
          items,
        };
        const res = initialDeal
          ? await updateDeal(initialDeal.id, payload)
          : await createDeal(payload);

        if (res && "error" in res && res.error) {
          setError(res.error);
          toast.error(res.error);
          return;
        }
        toast.success(isEdit ? "Deal updated!" : "Deal created!");
        onClose();
      } catch {
        const msg = isEdit ? "Could not update deal." : "Could not create deal.";
        setError(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={
        inModal
          ? "flex flex-col flex-1 min-h-0"
          : "rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 sm:p-5 flex flex-col gap-3.5"
      }
    >
      <div className={inModal ? "flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3" : "flex items-center justify-between"}>
        <div>
          <h2 className="font-semibold text-sm sm:text-base">{isEdit ? "Edit Deal" : "New Product Deal"}</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Pick existing products and set their deal price.
          </p>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={onClose}
          className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      <div className={inModal ? "flex flex-col gap-3 overflow-y-auto overscroll-contain p-4" : "flex flex-col gap-3.5"}>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Weekend Flash Sale"
            disabled={isPending}
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)] disabled:opacity-50"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Deal Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={isPending}
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm bg-white focus:outline-none disabled:opacity-50"
          >
            {DEAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Starts At *</label>
          <input
            type="datetime-local"
            required
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            disabled={isPending}
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm focus:outline-none disabled:opacity-50"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Ends At *</label>
          <input
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            disabled={isPending}
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm focus:outline-none disabled:opacity-50"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Banner Highlight (optional)</label>
          <input
            value={bannerText}
            onChange={(e) => setBannerText(e.target.value)}
            placeholder="e.g. Extra 25% Off This Weekend!"
            disabled={isPending}
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)] disabled:opacity-50"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Description (optional)</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description…"
            disabled={isPending}
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)] disabled:opacity-50"
          />
        </div>
      </div>

      {isEdit && (
        <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            disabled={isPending}
            className="h-4 w-4 rounded accent-[var(--accent)]"
          />
          <span>Deal is active</span>
        </label>
      )}

      {/* Existing product picker */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--foreground)]">
            Select Existing Products ({selectedIds.length} selected) *
          </span>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1">
                <Percent size={11} /> Quick discount:
              </span>
              {[10, 20, 30, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={isPending}
                  onClick={() => applyPercentDiscount(pct)}
                  className="rounded border border-[var(--border)] bg-white px-2 py-0.5 text-[11px] font-semibold hover:bg-[var(--navy-50)] disabled:opacity-50"
                >
                  -{pct}%
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
          />
          <input
            type="search"
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
            placeholder="Search products by code, name, or brand…"
            disabled={isPending}
            className="w-full rounded border border-[var(--border)] bg-white pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
          />
        </div>

        {/* Product list */}
        <div className="max-h-36 overflow-y-auto divide-y divide-[var(--border)] rounded border border-[var(--border)] bg-white">
          {filteredProducts.length === 0 ? (
            <p className="p-3 text-xs text-[var(--muted-foreground)] text-center">
              No matching active products found.
            </p>
          ) : (
            filteredProducts.map((p) => {
              const checked = p.id in selectedMap;
              return (
                <label
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs sm:text-sm hover:bg-[var(--muted)]/50 cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isPending}
                      onChange={() => toggleProduct(p.id)}
                      className="h-4 w-4 shrink-0 rounded accent-[var(--accent)]"
                    />
                    <span className="truncate font-medium">
                      {p.productCode && (
                        <span className="mr-1.5 rounded bg-[var(--muted)] px-1 py-0.5 font-mono text-[10px] font-semibold text-[var(--navy-800)]">
                          {p.productCode}
                        </span>
                      )}
                      {p.title}
                    </span>
                    {p.brand && (
                      <span className="hidden sm:inline text-xs text-[var(--muted-foreground)] shrink-0">
                        · {p.brand}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--navy-700)] shrink-0">
                    ${p.a1Price.toFixed(2)}
                  </span>
                </label>
              );
            })
          )}
        </div>

        {/* Selected products & deal prices */}
        {selectedIds.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-[var(--foreground)]">
              Deal Price per Product (optional)
            </p>
            <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
              {selectedIds.map((id) => {
                const product = productById.get(id);
                if (!product) return null;
                const val = selectedMap[id] ?? "";
                const parsedVal = val.trim() ? Number(val) : null;
                const extraOff =
                  parsedVal != null && Number.isFinite(parsedVal) && product.a1Price > 0 && parsedVal < product.a1Price
                    ? Math.round(((product.a1Price - parsedVal) / product.a1Price) * 100)
                    : null;

                return (
                  <div
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs sm:text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{product.title}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        A1LB: <span className="font-mono font-semibold">${product.a1Price.toFixed(2)}</span>
                        {extraOff != null && (
                          <span className="ml-2 font-semibold text-[var(--accent)]">
                            · {extraOff}% off
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="text-[11px] text-[var(--muted-foreground)]">
                        Deal $
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={val}
                          disabled={isPending}
                          placeholder={product.a1Price.toFixed(2)}
                          onChange={(e) =>
                            setSelectedMap((prev) => ({ ...prev, [id]: e.target.value }))
                          }
                          className="ml-1 w-20 rounded border border-[var(--border)] px-2 py-1 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => toggleProduct(id)}
                        className="text-[var(--muted-foreground)] hover:text-red-600 p-1"
                        title="Remove product"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs sm:text-sm text-red-700">
          {error}
        </p>
      )}
      </div>

      <div className={inModal ? "flex shrink-0 gap-2 border-t border-[var(--border)] bg-white px-4 py-3" : "flex gap-2"}>
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          {isPending ? (
            <><Loader2 size={14} className="animate-spin" /> {isEdit ? "Saving…" : "Creating…"}</>
          ) : (
            <><Plus size={14} /> {isEdit ? "Save Changes" : "Create Deal"}</>
          )}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function DealCreateForm({ products }: { products: DealProductOption[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} /> Add Deal
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} maxWidthClass="max-w-xl">
        <DealFormBody products={products} inModal onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { createDeal } from "./actions";

const DEAL_TYPES = ["DEAL_OF_DAY", "WEEKLY", "WEEKEND", "BUNDLE", "LIMITED"];

interface DealCreateFormProps {
  products: { id: string; title: string }[];
}

export function DealCreateForm({ products }: DealCreateFormProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    await createDeal(formData);
    setLoading(false);
    setOpen(false);
  }

  if (!open) {
    return (
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} /> Add Deal
      </Button>
    );
  }

  const now = new Date();
  const toLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return (
    <form action={submit} className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 flex flex-col gap-3">
      <h2 className="font-semibold text-sm">New Deal</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-[var(--muted-foreground)]">Title</label>
          <input name="title" required placeholder="Deal title"
            className="rounded border border-[var(--border)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-[var(--muted-foreground)]">Type</label>
          <select name="type" required
            className="rounded border border-[var(--border)] px-3 py-2 text-sm focus:outline-none">
            {DEAL_TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-[var(--muted-foreground)]">Starts At</label>
          <input name="startsAt" type="datetime-local" required defaultValue={toLocal(now)}
            className="rounded border border-[var(--border)] px-3 py-2 text-sm focus:outline-none" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-[var(--muted-foreground)]">Ends At</label>
          <input name="endsAt" type="datetime-local" required
            defaultValue={toLocal(new Date(now.getTime() + 7 * 86400000))}
            className="rounded border border-[var(--border)] px-3 py-2 text-sm focus:outline-none" />
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs text-[var(--muted-foreground)]">Description (optional)</label>
          <textarea name="description" rows={2} placeholder="Short description…"
            className="rounded border border-[var(--border)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label htmlFor="deal-products" className="text-xs text-[var(--muted-foreground)]">Products in this deal (optional)</label>
          <select id="deal-products" name="productIds" multiple size={Math.min(5, Math.max(products.length, 2))}
            className="rounded border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]">
            {products.map((product) => <option key={product.id} value={product.id}>{product.title}</option>)}
          </select>
          <p className="text-xs text-[var(--muted-foreground)]">Hold Ctrl or Command to select multiple products.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Create Deal
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

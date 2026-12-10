"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { createCategory } from "./actions";

export function CategoryCreateForm() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    await createCategory(formData);
    setLoading(false);
    setOpen(false);
  }

  if (!open) {
    return (
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} aria-hidden /> Add Category
      </Button>
    );
  }

  return (
    <form action={submit} className="flex items-center gap-2 flex-wrap">
      <input name="name" placeholder="Category name" required autoFocus
        className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
      <input name="sortOrder" type="number" defaultValue={0} placeholder="Order"
        className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm w-20 focus:outline-none" />
      <Button type="submit" variant="primary" size="sm" disabled={loading}>
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        Create
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}

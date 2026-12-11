"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { createCategory } from "./actions";

export function CategoryCreateForm() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await createCategory(formData);
        toast.success("Category created!");
        setOpen(false);
      } catch {
        toast.error("Could not create category.");
      }
    });
  }

  if (!open) {
    return (
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} aria-hidden /> Add Category
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-wrap">
      <input name="name" placeholder="Category name" required autoFocus disabled={isPending}
        className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)] disabled:opacity-50" />
      <input name="sortOrder" type="number" defaultValue={0} placeholder="Order" disabled={isPending}
        className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm w-20 focus:outline-none disabled:opacity-50" />
      <Button type="submit" variant="primary" size="sm" disabled={isPending}>
        {isPending ? <><Loader2 size={14} className="animate-spin" /> Creating…</> : <><Plus size={14} /> Create</>}
      </Button>
      <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}

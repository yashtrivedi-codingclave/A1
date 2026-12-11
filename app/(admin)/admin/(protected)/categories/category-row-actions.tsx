"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Check, X, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { updateCategory, deleteCategory } from "./actions";

interface Props {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export function CategoryRowActions({ id, name, sortOrder, isActive }: Props) {
  const [editing, setEditing] = useState(false);
  const [isSaving, startSave] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const busy = isSaving || isDeleting;

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startSave(async () => {
      try {
        await updateCategory(id, formData);
        toast.success("Category updated!");
        setEditing(false);
      } catch {
        toast.error("Could not update category.");
      }
    });
  }

  function remove() {
    if (!confirm("Delete this category? Products will not be deleted.")) return;
    startDelete(async () => {
      try {
        await deleteCategory(id);
        toast.success("Category deleted");
      } catch {
        toast.error("Could not delete category.");
      }
    });
  }

  if (editing) {
    return (
      <form onSubmit={handleSave} className="flex items-center gap-2 flex-wrap">
        <input name="name" defaultValue={name} required disabled={busy}
          className="rounded border border-[var(--border)] px-2 py-1 text-sm w-32 focus:outline-none focus:ring-1 focus:ring-[var(--navy-500)] disabled:opacity-50" />
        <input name="sortOrder" type="number" defaultValue={sortOrder} disabled={busy}
          className="rounded border border-[var(--border)] px-2 py-1 text-sm w-16 focus:outline-none focus:ring-1 focus:ring-[var(--navy-500)] disabled:opacity-50" />
        <select name="isActive" defaultValue={String(isActive)} disabled={busy}
          className="rounded border border-[var(--border)] px-2 py-1 text-sm focus:outline-none disabled:opacity-50">
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <Button type="submit" size="icon" variant="ghost" disabled={busy}
          className="text-[var(--navy-700)] hover:bg-[var(--navy-50)]">
          {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
        </Button>
        <Button type="button" size="icon" variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          <X size={13} />
        </Button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" disabled={busy} onClick={() => setEditing(true)}>
        <Pencil size={13} aria-hidden />
      </Button>
      <Button variant="ghost" size="icon" onClick={remove} disabled={busy}
        className="text-[var(--red-600)] hover:bg-[var(--red-50)]">
        {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} aria-hidden />}
      </Button>
    </div>
  );
}

"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Check, X, Loader2 } from "lucide-react";
import { updateCategory, deleteCategory } from "./actions";

interface Props {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export function CategoryRowActions({ id, name, sortOrder, isActive }: Props) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);

  async function save(formData: FormData) {
    setLoading("save");
    await updateCategory(id, formData);
    setLoading(null);
    setEditing(false);
  }

  async function remove() {
    if (!confirm("Delete this category? Products will not be deleted.")) return;
    setLoading("delete");
    await deleteCategory(id);
    setLoading(null);
  }

  if (editing) {
    return (
      <form action={save} className="flex items-center gap-2 flex-wrap">
        <input name="name" defaultValue={name} required
          className="rounded border border-[var(--border)] px-2 py-1 text-sm w-32 focus:outline-none focus:ring-1 focus:ring-[var(--navy-500)]" />
        <input name="sortOrder" type="number" defaultValue={sortOrder}
          className="rounded border border-[var(--border)] px-2 py-1 text-sm w-16 focus:outline-none focus:ring-1 focus:ring-[var(--navy-500)]" />
        <select name="isActive" defaultValue={String(isActive)}
          className="rounded border border-[var(--border)] px-2 py-1 text-sm focus:outline-none">
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <Button type="submit" size="icon" variant="ghost" disabled={!!loading}
          className="text-[var(--navy-700)] hover:bg-[var(--navy-50)]">
          {loading === "save" ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={() => setEditing(false)}>
          <X size={13} />
        </Button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" onClick={() => setEditing(true)}>
        <Pencil size={13} aria-hidden />
      </Button>
      <Button variant="ghost" size="icon" onClick={remove} disabled={loading === "delete"}
        className="text-[var(--red-600)] hover:bg-[var(--red-50)]">
        {loading === "delete" ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} aria-hidden />}
      </Button>
    </div>
  );
}

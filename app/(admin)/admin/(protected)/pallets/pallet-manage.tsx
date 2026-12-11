"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPallet, updatePallet, updatePalletStatus, deletePallet } from "./actions";
import { Plus, Trash2, Loader2, CheckCircle, Pencil, X } from "lucide-react";
import { toast } from "react-toastify";

export interface EditablePallet {
  id: string;
  palletId: string;
  title: string;
  theme: string | null;
  unitCount: number;
  totalRetail: number;
  a1Price: number;
  notes: string | null;
  status: string;
}

export function CreatePalletForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [palletId, setPalletId] = useState("");
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState("");
  const [unitCount, setUnitCount] = useState("");
  const [totalRetail, setTotalRetail] = useState("");
  const [a1Price, setA1Price] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("AVAILABLE");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setPalletId(""); setTitle(""); setTheme(""); setUnitCount("");
    setTotalRetail(""); setA1Price(""); setNotes(""); setStatus("AVAILABLE");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createPallet({
        palletId, title, theme: theme || undefined,
        unitCount: parseInt(unitCount) || 0,
        totalRetail: parseFloat(totalRetail) || 0,
        a1Price: parseFloat(a1Price) || 0,
        notes: notes || undefined,
        status,
      }).catch((err: Error) => ({ error: err.message }));
      if ("error" in res && res.error) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("Pallet created!");
      setDone(true);
      reset();
      router.refresh();
      setTimeout(() => { setDone(false); setOpen(false); }, 1200);
    });
  }

  if (!open) {
    return (
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={14} /> Create Pallet
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-base">New Pallet</h3>
        <button
          type="button"
          disabled={isPending}
          onClick={() => { setOpen(false); reset(); }}
          className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-50"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <Label>Pallet ID *</Label>
          <Input required disabled={isPending} value={palletId} onChange={(e) => setPalletId(e.target.value)} placeholder="PTBP92558" />
        </div>
        <div className="flex flex-col gap-1 lg:col-span-2">
          <Label>Title *</Label>
          <Input required disabled={isPending} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Mixed Electronics Pallet" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Theme / Category</Label>
          <Input disabled={isPending} value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Electronics" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Unit Count</Label>
          <Input disabled={isPending} type="number" min="0" value={unitCount} onChange={(e) => setUnitCount(e.target.value)} placeholder="0" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Status</Label>
          <select disabled={isPending} value={status} onChange={(e) => setStatus(e.target.value)} className="h-11 rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]">
            <option value="AVAILABLE">Available</option>
            <option value="RESERVED">Reserved</option>
            <option value="SOLD">Sold</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <Label>Total Retail ($)</Label>
          <Input disabled={isPending} type="number" min="0" step="0.01" value={totalRetail} onChange={(e) => setTotalRetail(e.target.value)} placeholder="0.00" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>A1 Price ($)</Label>
          <Input disabled={isPending} type="number" min="0" step="0.01" value={a1Price} onChange={(e) => setA1Price(e.target.value)} placeholder="0.00" />
        </div>
        <div className="flex flex-col gap-1 lg:col-span-3">
          <Label>Notes</Label>
          <textarea disabled={isPending} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Internal or public pallet notes…" className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
        </div>
      </div>
      {error && <p className="text-sm text-[var(--red-600)]">{error}</p>}
      {done && <p className="text-sm text-green-600 flex items-center gap-1.5"><CheckCircle size={14} /> Pallet created!</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          {isPending ? <><Loader2 size={12} className="animate-spin" /> Creating…</> : <><Plus size={12} /> Create</>}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={() => { setOpen(false); reset(); }}>Cancel</Button>
      </div>
    </form>
  );
}

export function PalletEditForm({
  pallet,
  onDone,
}: {
  pallet: EditablePallet;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [palletId, setPalletId] = useState(pallet.palletId);
  const [title, setTitle] = useState(pallet.title);
  const [theme, setTheme] = useState(pallet.theme ?? "");
  const [unitCount, setUnitCount] = useState(String(pallet.unitCount));
  const [totalRetail, setTotalRetail] = useState(String(pallet.totalRetail));
  const [a1Price, setA1Price] = useState(String(pallet.a1Price));
  const [notes, setNotes] = useState(pallet.notes ?? "");
  const [status, setStatus] = useState(pallet.status);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await updatePallet(pallet.id, {
        palletId,
        title,
        theme: theme || undefined,
        unitCount: parseInt(unitCount) || 0,
        totalRetail: parseFloat(totalRetail) || 0,
        a1Price: parseFloat(a1Price) || 0,
        notes: notes || undefined,
        status,
      }).catch((err: Error) => ({ error: err.message }));

      if ("error" in res && res.error) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("Pallet updated!");
      router.refresh();
      onDone?.();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-base">Edit Pallet</h3>
        {onDone && (
          <button
            type="button"
            disabled={isPending}
            onClick={onDone}
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-50"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <Label>Pallet ID *</Label>
          <Input required disabled={isPending} value={palletId} onChange={(e) => setPalletId(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1 lg:col-span-2">
          <Label>Title *</Label>
          <Input required disabled={isPending} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Theme / Category</Label>
          <Input disabled={isPending} value={theme} onChange={(e) => setTheme(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Unit Count</Label>
          <Input disabled={isPending} type="number" min="0" value={unitCount} onChange={(e) => setUnitCount(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Status</Label>
          <select disabled={isPending} value={status} onChange={(e) => setStatus(e.target.value)} className="h-11 rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]">
            <option value="AVAILABLE">Available</option>
            <option value="RESERVED">Reserved</option>
            <option value="SOLD">Sold</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <Label>Total Retail ($)</Label>
          <Input disabled={isPending} type="number" min="0" step="0.01" value={totalRetail} onChange={(e) => setTotalRetail(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label>A1 Price ($)</Label>
          <Input disabled={isPending} type="number" min="0" step="0.01" value={a1Price} onChange={(e) => setA1Price(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1 lg:col-span-3">
          <Label>Notes</Label>
          <textarea disabled={isPending} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
        </div>
      </div>
      {error && <p className="text-sm text-[var(--red-600)]">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          {isPending ? <><Loader2 size={12} className="animate-spin" /> Saving…</> : "Save Changes"}
        </Button>
        {onDone && (
          <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export function EditPalletButton({ pallet }: { pallet: EditablePallet }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        title={`Edit pallet ${pallet.palletId}`}
      >
        <Pencil size={14} aria-hidden />
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
          onClick={() => setOpen(false)}
        >
          <div className="w-full max-w-2xl my-8" onClick={(e) => e.stopPropagation()}>
            <PalletEditForm pallet={pallet} onDone={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

export function PalletStatusSelect({ id, currentStatus }: { id: string; currentStatus: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value;
    startTransition(async () => {
      await updatePalletStatus(id, val);
      toast.success("Pallet status updated");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1">
      <select
        value={currentStatus}
        onChange={handleChange}
        disabled={isPending}
        className="rounded-md border border-[var(--border)] px-2 py-1 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[var(--navy-500)] disabled:opacity-60"
      >
        <option value="AVAILABLE">Available</option>
        <option value="RESERVED">Reserved</option>
        <option value="SOLD">Sold</option>
      </select>
      {isPending && <Loader2 size={12} className="animate-spin text-[var(--muted-foreground)]" />}
    </div>
  );
}

export function DeletePalletButton({ id, palletId }: { id: string; palletId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm(`Delete pallet ${palletId}? This cannot be undone.`)) return;
    startTransition(async () => {
      await deletePallet(id);
      toast.success("Pallet deleted");
      router.refresh();
    });
  }

  return (
    <button onClick={handleDelete} disabled={isPending} title="Delete pallet" className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--red-600)] disabled:cursor-not-allowed disabled:opacity-50">
      {isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
    </button>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPallet, updatePallet, updatePalletStatus, deletePallet } from "./actions";
import { Plus, Trash2, Loader2, CheckCircle, Pencil, X, Upload } from "lucide-react";
import { toast } from "react-toastify";
import { Modal } from "@/components/ui/modal";
import { CsvImportClient } from "../import/csv-import-client";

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

export function ImportPalletsCsvButton({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Upload size={14} /> Import Excel / CSV
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} maxWidthClass="max-w-xl">
        <div className="flex flex-col flex-1 min-h-0">
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <div>
              <h3 className="font-bold text-sm sm:text-base">Import Pallets from Excel / CSV</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Upload a supplier pallet manifest Excel (.xlsx) or CSV (.csv) to bulk-create pallets and items.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain p-4">
            <CsvImportClient />
          </div>
        </div>
      </Modal>
    </>
  );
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
      setTimeout(() => { setDone(false); setOpen(false); }, 900);
    });
  }

  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={14} /> Create Pallet
      </Button>
      <Modal open={open} onClose={() => { if (!isPending) { setOpen(false); reset(); } }} maxWidthClass="max-w-xl">
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h3 className="font-bold text-sm sm:text-base">New Pallet</h3>
            <button
              type="button"
              disabled={isPending}
              onClick={() => { setOpen(false); reset(); }}
              className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-50"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex flex-col gap-3 overflow-y-auto overscroll-contain p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="flex flex-col gap-1 col-span-2 sm:col-span-1">
                <Label className="text-xs">Pallet ID *</Label>
                <Input className="h-10" required disabled={isPending} value={palletId} onChange={(e) => setPalletId(e.target.value)} placeholder="PTBP92558" />
              </div>
              <div className="flex flex-col gap-1 col-span-2">
                <Label className="text-xs">Title *</Label>
                <Input className="h-10" required disabled={isPending} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Mixed Electronics Pallet" />
              </div>
              <div className="flex flex-col gap-1 col-span-2 sm:col-span-1">
                <Label className="text-xs">Theme / Category</Label>
                <Input className="h-10" disabled={isPending} value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Electronics" />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">Unit Count</Label>
                <Input className="h-10" disabled={isPending} type="number" min="0" value={unitCount} onChange={(e) => setUnitCount(e.target.value)} placeholder="0" />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">Status</Label>
                <select disabled={isPending} value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]">
                  <option value="AVAILABLE">Available</option>
                  <option value="RESERVED">Reserved</option>
                  <option value="SOLD">Sold</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">Total Retail ($)</Label>
                <Input className="h-10" disabled={isPending} type="number" min="0" step="0.01" value={totalRetail} onChange={(e) => setTotalRetail(e.target.value)} placeholder="0.00" />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">A1LB Price ($)</Label>
                <Input className="h-10" disabled={isPending} type="number" min="0" step="0.01" value={a1Price} onChange={(e) => setA1Price(e.target.value)} placeholder="0.00" />
              </div>
              <div className="flex flex-col gap-1 col-span-2 sm:col-span-3">
                <Label className="text-xs">Notes</Label>
                <textarea disabled={isPending} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Internal or public pallet notes…" className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
              </div>
            </div>
            {error && <p className="text-sm text-[var(--red-600)]">{error}</p>}
            {done && <p className="text-sm text-green-600 flex items-center gap-1.5"><CheckCircle size={14} /> Pallet created!</p>}
          </div>
          <div className="flex shrink-0 gap-2 border-t border-[var(--border)] bg-white px-4 py-3">
            <Button type="submit" variant="primary" size="sm" disabled={isPending}>
              {isPending ? <><Loader2 size={12} className="animate-spin" /> Creating…</> : <><Plus size={12} /> Create</>}
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={() => { setOpen(false); reset(); }}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function PalletEditForm({
  pallet,
  inModal = false,
  onDone,
}: {
  pallet: EditablePallet;
  inModal?: boolean;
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
    <form
      onSubmit={handleSubmit}
      className={
        inModal
          ? "flex flex-col flex-1 min-h-0"
          : "rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-5 flex flex-col gap-4"
      }
    >
      <div className={inModal ? "flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3" : "flex items-center justify-between"}>
        <h3 className="font-bold text-sm sm:text-base">Edit Pallet</h3>
        {onDone && (
          <button
            type="button"
            disabled={isPending}
            onClick={onDone}
            className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-50"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className={inModal ? "flex flex-col gap-3 overflow-y-auto overscroll-contain p-4" : "flex flex-col gap-4"}>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="flex flex-col gap-1 col-span-2 sm:col-span-1">
            <Label className="text-xs">Pallet ID *</Label>
            <Input className="h-10" required disabled={isPending} value={palletId} onChange={(e) => setPalletId(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1 col-span-2">
            <Label className="text-xs">Title *</Label>
            <Input className="h-10" required disabled={isPending} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1 col-span-2 sm:col-span-1">
            <Label className="text-xs">Theme / Category</Label>
            <Input className="h-10" disabled={isPending} value={theme} onChange={(e) => setTheme(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Unit Count</Label>
            <Input className="h-10" disabled={isPending} type="number" min="0" value={unitCount} onChange={(e) => setUnitCount(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Status</Label>
            <select disabled={isPending} value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]">
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="SOLD">Sold</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Total Retail ($)</Label>
            <Input className="h-10" disabled={isPending} type="number" min="0" step="0.01" value={totalRetail} onChange={(e) => setTotalRetail(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">A1LB Price ($)</Label>
            <Input className="h-10" disabled={isPending} type="number" min="0" step="0.01" value={a1Price} onChange={(e) => setA1Price(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1 col-span-2 sm:col-span-3">
            <Label className="text-xs">Notes</Label>
            <textarea disabled={isPending} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]" />
          </div>
        </div>
        {error && <p className="text-sm text-[var(--red-600)]">{error}</p>}
      </div>

      <div className={inModal ? "flex shrink-0 gap-2 border-t border-[var(--border)] bg-white px-4 py-3" : "flex gap-2"}>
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
      <Modal open={open} onClose={() => setOpen(false)} maxWidthClass="max-w-xl">
        <PalletEditForm pallet={pallet} inModal onDone={() => setOpen(false)} />
      </Modal>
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

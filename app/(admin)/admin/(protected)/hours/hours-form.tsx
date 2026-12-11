"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveBusinessHours, saveHolidayOverride, deleteHolidayOverride } from "./actions";
import { CheckCircle, Loader2, Trash2, Plus } from "lucide-react";
import { toast } from "react-toastify";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface DayRow {
  id: string | null;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

interface Override {
  id: string;
  date: string;
  label: string | null;
  isClosed: boolean;
  openTime: string | null;
  closeTime: string | null;
}

interface Props {
  days: DayRow[];
  overrides: Override[];
}

export function HoursForm({ days: initialDays, overrides: initialOverrides }: Props) {
  const [days, setDays] = useState(initialDays);
  const [overrides, setOverrides] = useState(initialOverrides);
  const [saved, setSaved] = useState(false);
  const [isSavingHours, startSaveHours] = useTransition();
  const [isAddingOverride, startAddOverride] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // New override form state
  const [newDate, setNewDate] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newClosed, setNewClosed] = useState(true);
  const [newOpen, setNewOpen] = useState("10:00");
  const [newClose, setNewClose] = useState("18:00");

  function updateDay(i: number, field: keyof DayRow, value: string | boolean) {
    setDays((prev) => prev.map((d, idx) => idx === i ? { ...d, [field]: value } : d));
  }

  function handleSave() {
    setSaved(false);
    startSaveHours(async () => {
      await saveBusinessHours(days.map((d) => ({
        dayOfWeek: d.dayOfWeek,
        openTime: d.openTime,
        closeTime: d.closeTime,
        isClosed: d.isClosed,
      })));
      toast.success("Business hours saved!");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    });
  }

  function handleAddOverride() {
    if (!newDate) return;
    startAddOverride(async () => {
      await saveHolidayOverride({ date: newDate, label: newLabel, isClosed: newClosed, openTime: newOpen, closeTime: newClose });
      setOverrides((prev) => [
        ...prev,
        { id: Date.now().toString(), date: newDate, label: newLabel || null, isClosed: newClosed, openTime: newOpen, closeTime: newClose },
      ]);
      toast.success("Holiday override created!");
      setNewDate(""); setNewLabel(""); setNewClosed(true);
    });
  }

  async function handleDeleteOverride(id: string) {
    setDeletingId(id);
    try {
      await deleteHolidayOverride(id);
      setOverrides((prev) => prev.filter((o) => o.id !== id));
      toast.success("Holiday override removed");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Weekly hours */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-6">
        <h2 className="font-bold text-lg mb-4">Weekly Schedule</h2>
        <div className="flex flex-col divide-y divide-[var(--border)]">
          {days.map((day, i) => (
            <div key={day.dayOfWeek} className="flex flex-wrap items-center gap-3 py-3">
              <span className="w-28 font-medium text-sm">{DAY_NAMES[day.dayOfWeek]}</span>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={day.isClosed}
                  onChange={(e) => updateDay(i, "isClosed", e.target.checked)}
                  className="rounded"
                />
                Closed
              </label>
              {!day.isClosed && (
                <>
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`open-${i}`} className="text-xs text-[var(--muted-foreground)]">Open</Label>
                    <Input id={`open-${i}`} type="time" value={day.openTime} onChange={(e) => updateDay(i, "openTime", e.target.value)} className="w-32 text-sm" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`close-${i}`} className="text-xs text-[var(--muted-foreground)]">Close</Label>
                    <Input id={`close-${i}`} type="time" value={day.closeTime} onChange={(e) => updateDay(i, "closeTime", e.target.value)} className="w-32 text-sm" />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Button variant="primary" onClick={handleSave} disabled={isSavingHours}>
            {isSavingHours ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Save Hours"}
          </Button>
          {saved && <span className="flex items-center gap-1.5 text-sm text-green-600"><CheckCircle size={15} /> Saved!</span>}
        </div>
      </section>

      {/* Holiday overrides */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-6">
        <h2 className="font-bold text-lg mb-4">Holiday Overrides</h2>
        {overrides.length > 0 ? (
          <ul className="mb-4 flex flex-col gap-2">
            {overrides.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm">
                <div>
                  <span className="font-medium">{o.date}</span>
                  {o.label && <span className="ml-2 text-[var(--muted-foreground)]">{o.label}</span>}
                  <span className={`ml-2 text-xs font-semibold ${o.isClosed ? "text-[var(--red-600)]" : "text-green-600"}`}>
                    {o.isClosed ? "Closed" : `${o.openTime} – ${o.closeTime}`}
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteOverride(o.id)}
                  disabled={deletingId === o.id}
                  className="text-[var(--muted-foreground)] hover:text-[var(--red-600)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId === o.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-4 text-sm text-[var(--muted-foreground)]">No holiday overrides yet.</p>
        )}
        {/* Add override */}
        <div className="rounded-[var(--radius)] border border-[var(--border)] p-4 flex flex-col gap-3">
          <p className="text-sm font-semibold flex items-center gap-1.5"><Plus size={14} /> Add Holiday Override</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <Label className="text-xs">Date</Label>
              <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs">Label (optional)</Label>
              <Input placeholder="e.g. Christmas" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={newClosed} onChange={(e) => setNewClosed(e.target.checked)} className="rounded" />
            Closed all day
          </label>
          {!newClosed && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs text-[var(--muted-foreground)]">Open</Label>
                <Input type="time" value={newOpen} onChange={(e) => setNewOpen(e.target.value)} className="w-32 text-sm" />
              </div>
              <div className="flex items-center gap-1.5">
                <Label className="text-xs text-[var(--muted-foreground)]">Close</Label>
                <Input type="time" value={newClose} onChange={(e) => setNewClose(e.target.value)} className="w-32 text-sm" />
              </div>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={handleAddOverride} disabled={!newDate || isAddingOverride}>
            {isAddingOverride ? <><Loader2 size={12} className="animate-spin" /> Creating…</> : <><Plus size={12} /> Add Override</>}
          </Button>
        </div>
      </section>
    </div>
  );
}

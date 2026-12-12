"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Download, FileSpreadsheet, Plus, Printer, Search, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LabelSheet } from "@/components/labels/label-sheet";
import { LABEL_JOB_STORAGE_KEY, type LabelJob } from "@/lib/labels/job";
import {
  DEFAULT_SHEET,
  DEFAULT_STYLE,
  MAX_LABELS_PER_JOB,
  centeredMargins,
  countLabels,
  expandLabels,
  labelsPerSheet,
  paginate,
  validateSheet,
  type LabelRow,
  type SheetConfig,
} from "@/lib/labels/layout";

type ProductHit = { id: string; title: string; qty: number; label: LabelRow };

const inputClass =
  "w-full rounded-[var(--radius)] border border-[var(--border)] bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[var(--navy-500)]";
const PREVIEW_SCALE = 0.62;
const MAX_PREVIEW_SHEETS = 2;

let rowCounter = 0;
const newId = () => `row-${Date.now().toString(36)}-${rowCounter++}`;

export function LabelMaker() {
  const [rows, setRows] = useState<LabelRow[]>([]);
  const [showOutline, setShowOutline] = useState(DEFAULT_STYLE.showOutline);
  const [startPosition, setStartPosition] = useState(1);
  const [config, setConfig] = useState<SheetConfig>(DEFAULT_SHEET);
  const [tab, setTab] = useState<"products" | "excel" | "manual">("products");

  const [background, setBackground] = useState(DEFAULT_STYLE.background);
  const [textColor, setTextColor] = useState(DEFAULT_STYLE.textColor);
  const style = useMemo(() => ({ background, textColor, showOutline }), [background, textColor, showOutline]);
  const total = countLabels(rows);
  const problems = validateSheet(config);
  const perSheet = problems.length ? 0 : labelsPerSheet(config);

  const addRows = useCallback((incoming: LabelRow[]) => {
    setRows((current) => {
      const next = [...current];
      for (const row of incoming) {
        // Same product added twice just bumps its copies.
        const existing = next.findIndex((item) => item.id === row.id);
        if (existing >= 0) next[existing] = { ...next[existing], copies: next[existing].copies + row.copies };
        else next.push(row);
      }
      return next;
    });
  }, []);

  const updateRow = (id: string, patch: Partial<LabelRow>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  function print() {
    if (rows.length === 0) return toast.error("Add at least one label first.");
    if (problems.length) return toast.error(problems[0]);
    if (total > MAX_LABELS_PER_JOB) return toast.error(`Maximum ${MAX_LABELS_PER_JOB} labels per print job.`);
    const job: LabelJob = { rows, style, config, startPosition };
    try {
      window.localStorage.setItem(LABEL_JOB_STORAGE_KEY, JSON.stringify(job));
    } catch {
      return toast.error("Could not save the print job in this browser.");
    }
    window.open("/admin/label-print", "_blank");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-[var(--radius)] border border-[var(--border)] bg-white">
          <div role="tablist" aria-label="Where do the labels come from?" className="flex flex-wrap gap-1 border-b border-[var(--border)] p-2">
            {(
              [
                ["products", "From my products"],
                ["excel", "Upload Excel / CSV"],
                ["manual", "Type one in"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  tab === value ? "bg-[var(--navy-900)] text-white" : "text-[var(--foreground)] hover:bg-[var(--muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="p-4">
            {tab === "products" && <ProductPicker onAdd={addRows} />}
            {tab === "excel" && <ExcelUpload onAdd={addRows} />}
            {tab === "manual" && <ManualForm onAdd={addRows} />}
          </div>
        </section>

        <section className="rounded-[var(--radius)] border border-[var(--border)] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
            <h2 className="font-display text-base font-black">
              Labels to print <span className="font-body text-sm font-medium text-[var(--muted-foreground)]">({rows.length} items · {total} labels)</span>
            </h2>
            {rows.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setRows([])}>
                <Trash2 size={14} aria-hidden /> Clear all
              </Button>
            )}
          </div>

          {rows.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-[var(--muted-foreground)]">
              Nothing yet. Search your products, upload an Excel sheet, or type a label in.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--muted)] text-left text-xs uppercase tracking-wide text-[var(--muted-foreground)]">
                    <th className="px-3 py-2">Code (not printed)</th>
                    <th className="px-3 py-2">Dep</th>
                    <th className="px-3 py-2">Retail $</th>
                    <th className="px-3 py-2">A1LB $</th>
                    <th className="px-3 py-2">Copies</th>
                    <th className="px-3 py-2 text-right">
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3 py-1.5">
                        <input aria-label="Product code" className={`${inputClass} min-w-24`} value={row.code} onChange={(e) => updateRow(row.id, { code: e.target.value })} />
                      </td>
                      <td className="px-3 py-1.5">
                        <input aria-label="Department" className={`${inputClass} min-w-28`} value={row.dep} onChange={(e) => updateRow(row.id, { dep: e.target.value })} />
                      </td>
                      <td className="px-3 py-1.5">
                        <MoneyInput label="Retail price" value={row.retail} onChange={(retail) => updateRow(row.id, { retail })} />
                      </td>
                      <td className="px-3 py-1.5">
                        <MoneyInput label="A1LB price" value={row.price} onChange={(price) => updateRow(row.id, { price })} />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          aria-label="Copies"
                          type="number"
                          min={1}
                          max={MAX_LABELS_PER_JOB}
                          className={`${inputClass} w-20`}
                          value={row.copies}
                          onChange={(e) => updateRow(row.id, { copies: Math.max(1, Math.floor(Number(e.target.value)) || 1) })}
                        />
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <button
                          type="button"
                          aria-label={`Remove ${row.code || "label"}`}
                          onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                          className="rounded-lg p-2 text-[var(--muted-foreground)] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        <section className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
          <h2 className="font-display text-base font-black">Label settings</h2>
          <p className="mb-3 text-xs text-[var(--muted-foreground)]">
            {config.labelWidth}″ × {config.labelHeight}″ labels on {config.pageWidth}″ × {config.pageHeight}″ paper · {config.columns} × {config.rows} = {perSheet || "—"} per sheet
          </p>

          <div className="mb-4 grid gap-3 rounded-lg bg-[var(--muted)] p-3">
            <ColorField label="Label background" value={background} onChange={setBackground} presets={BACKGROUND_PRESETS} />
            <ColorField label="Text colour" value={textColor} onChange={setTextColor} presets={TEXT_PRESETS} />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBackground(DEFAULT_STYLE.background);
                setTextColor(DEFAULT_STYLE.textColor);
              }}
            >
              Reset to gray + black
            </Button>
          </div>

          <div className="grid gap-3">
            <label className="grid gap-1 text-xs font-semibold">
              Start at label position (partly used sheet)
              <input
                type="number"
                min={1}
                max={Math.max(perSheet, 1)}
                className={inputClass}
                value={startPosition}
                onChange={(e) => setStartPosition(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
              />
            </label>
          </div>

          <div className="mt-3 grid gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={showOutline} onChange={(e) => setShowOutline(e.target.checked)} /> Dashed outline (for plain paper tests)
            </label>
          </div>

          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold">Advanced sheet layout</summary>
            <AdvancedLayout config={config} onChange={setConfig} />
          </details>

          {problems.length > 0 && (
            <ul role="alert" className="mt-3 list-disc pl-5 text-xs text-red-600">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-black">Preview</h2>
            <Button onClick={print} disabled={rows.length === 0 || problems.length > 0}>
              <Printer size={14} aria-hidden /> Print {total > 0 ? `${total} label${total === 1 ? "" : "s"}` : ""}
            </Button>
          </div>
          <Preview rows={rows} config={config} style={style} startPosition={startPosition} />
        </section>
      </aside>
    </div>
  );
}

const BACKGROUND_PRESETS = [
  { name: "Gray", value: "#d9d9d9" },
  { name: "White", value: "#ffffff" },
  { name: "Yellow", value: "#ffe600" },
  { name: "Orange", value: "#ff6a00" },
  { name: "Light blue", value: "#bfdbfe" },
  { name: "Light green", value: "#bbf7d0" },
];
const TEXT_PRESETS = [
  { name: "Black", value: "#000000" },
  { name: "White", value: "#ffffff" },
  { name: "Navy", value: "#0b1f4b" },
  { name: "Red", value: "#b91c1c" },
];

function ColorField({
  label,
  value,
  onChange,
  presets,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  presets: Array<{ name: string; value: string }>;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-semibold">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-12 cursor-pointer rounded border border-[var(--border)] bg-white p-0.5"
        />
        <code className="text-xs uppercase text-[var(--muted-foreground)]">{value}</code>
        <div className="flex gap-1" role="group" aria-label={`${label} presets`}>
          {presets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              title={preset.name}
              aria-label={`${label}: ${preset.name}`}
              aria-pressed={preset.value.toLowerCase() === value.toLowerCase()}
              onClick={() => onChange(preset.value)}
              style={{ background: preset.value }}
              className="h-6 w-6 rounded-full border border-[var(--border)] aria-pressed:ring-2 aria-pressed:ring-[var(--navy-500)] aria-pressed:ring-offset-1"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function MoneyInput({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) {
  return (
    <input
      aria-label={label}
      type="number"
      min={0}
      step="0.01"
      className={`${inputClass} w-24`}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
    />
  );
}

function Preview({ rows, config, style, startPosition }: { rows: LabelRow[]; config: SheetConfig; style: LabelJob["style"]; startPosition: number }) {
  const pages = useMemo(
    () => (validateSheet(config).length ? [] : paginate(expandLabels(rows), config, startPosition)),
    [rows, config, startPosition],
  );
  if (pages.length === 0) {
    return <p className="rounded-lg bg-[var(--muted)] p-6 text-center text-sm text-[var(--muted-foreground)]">The sheet preview appears here.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {pages.slice(0, MAX_PREVIEW_SHEETS).map((slots, index) => (
        <div key={index}>
          <p className="mb-1 text-xs text-[var(--muted-foreground)]">
            Sheet {index + 1} of {pages.length}
          </p>
          <div
            className="overflow-hidden rounded border border-[var(--border)] bg-white shadow-sm"
            style={{ width: `${config.pageWidth * PREVIEW_SCALE}in`, height: `${config.pageHeight * PREVIEW_SCALE}in`, maxWidth: "100%" }}
          >
            <div style={{ transform: `scale(${PREVIEW_SCALE})`, transformOrigin: "top left", width: `${config.pageWidth}in` }}>
              <LabelSheet slots={slots} config={config} style={{ ...style, showOutline: true }} />
            </div>
          </div>
        </div>
      ))}
      {pages.length > MAX_PREVIEW_SHEETS && (
        <p className="text-xs text-[var(--muted-foreground)]">+ {pages.length - MAX_PREVIEW_SHEETS} more sheet(s) will be printed.</p>
      )}
    </div>
  );
}

function AdvancedLayout({ config, onChange }: { config: SheetConfig; onChange: (config: SheetConfig) => void }) {
  const fields: Array<[keyof SheetConfig, string]> = [
    ["columns", "Columns"],
    ["rows", "Rows"],
    ["labelWidth", "Label width (in)"],
    ["labelHeight", "Label height (in)"],
    ["marginLeft", "Left margin (in)"],
    ["marginTop", "Top margin (in)"],
    ["gapX", "Column gap (in)"],
    ["gapY", "Row gap (in)"],
  ];
  const set = (key: keyof SheetConfig, value: number) => onChange({ ...config, [key]: value });
  return (
    <div className="mt-3 grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        {fields.map(([key, label]) => (
          <label key={key} className="grid gap-1 text-xs font-semibold">
            {label}
            <input
              type="number"
              step={key === "columns" || key === "rows" ? 1 : 0.01}
              min={0}
              className={inputClass}
              value={Number.isFinite(config[key]) ? config[key] : ""}
              onChange={(e) => set(key, Number(e.target.value))}
            />
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onChange({ ...config, ...centeredMargins(config) })}>
          Centre on page
        </Button>
        <Button variant="outline" size="sm" onClick={() => onChange(DEFAULT_SHEET)}>
          Reset (2″ × 1″, 4 × 10)
        </Button>
      </div>
    </div>
  );
}

function ProductPicker({ onAdd }: { onAdd: (rows: LabelRow[]) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/admin/labels/products?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as { products: ProductHit[] };
        setHits(data.products);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError("Could not load products.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="grid gap-3">
      <div className="relative">
        <Search size={15} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
        <input
          aria-label="Search products"
          placeholder="Search by name, product code, UPC or brand…"
          className={`${inputClass} pl-9`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <ul className="max-h-72 divide-y divide-[var(--border)] overflow-y-auto rounded-[var(--radius)] border border-[var(--border)]">
        {hits.length === 0 && !loading && <li className="p-4 text-center text-sm text-[var(--muted-foreground)]">No products found.</li>}
        {hits.map((hit) => (
          <li key={hit.id} className="flex items-center justify-between gap-3 p-2.5 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{hit.title}</p>
              <p className="truncate text-xs text-[var(--muted-foreground)]">
                {hit.label.code || "no code"} · {hit.label.dep || "no category"} · ${hit.label.price?.toFixed(2)} (retail ${hit.label.retail?.toFixed(2)}) · stock {hit.qty}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => onAdd([{ ...hit.label, copies: Math.max(1, hit.qty) }])}>
              <Plus size={14} aria-hidden /> Add {Math.max(1, hit.qty)}
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-[var(--muted-foreground)]">“Add” prints one label per unit in stock. Change copies in the table below.</p>
    </div>
  );
}

function ExcelUpload({ onAdd }: { onAdd: (rows: LabelRow[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);

  async function upload(file: File) {
    setBusy(true);
    setMessages([]);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/labels/parse", { method: "POST", body });
      const data = (await response.json()) as { rows?: LabelRow[]; errors?: string[]; warnings?: string[]; error?: string };
      if (!response.ok || !data.rows) {
        setMessages(data.errors?.length ? data.errors : [data.error ?? "Upload failed."]);
        toast.error(data.error ?? "Upload failed.");
        return;
      }
      onAdd(data.rows.map((row) => ({ ...row, id: newId() })));
      setMessages([...(data.errors ?? []), ...(data.warnings ?? [])]);
      toast.success(`${data.rows.length} label row${data.rows.length === 1 ? "" : "s"} added from ${file.name}.`);
    } catch {
      toast.error("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-[var(--muted-foreground)]">
        For items that are not on the website. Columns: <strong>Product Code, Department, Retail Price, A1LB Price</strong> (optional: Copies).
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => inputRef.current?.click()} disabled={busy}>
          <Upload size={14} aria-hidden /> {busy ? "Reading…" : "Choose Excel / CSV"}
        </Button>
        <Button variant="outline" asChild>
          <a href="/api/admin/labels/template" download>
            <FileSpreadsheet size={14} aria-hidden /> Sample .xlsx
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href="/api/admin/labels/template?format=csv" download>
            <Download size={14} aria-hidden /> Sample .csv
          </a>
        </Button>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </div>
      {messages.length > 0 && (
        <ul className="max-h-40 list-disc overflow-y-auto rounded-lg bg-amber-50 p-3 pl-7 text-xs text-amber-900">
          {messages.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ManualForm({ onAdd }: { onAdd: (rows: LabelRow[]) => void }) {
  const [code, setCode] = useState("");
  const [dep, setDep] = useState("");
  const [retail, setRetail] = useState("");
  const [price, setPrice] = useState("");
  const [copies, setCopies] = useState("1");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const priceNumber = Number(price);
    if (price === "" || !Number.isFinite(priceNumber) || priceNumber < 0) return toast.error("Enter the A1LB price.");
    const retailNumber = retail === "" ? null : Number(retail);
    onAdd([
      {
        id: newId(),
        code: code.trim(),
        dep: dep.trim(),
        retail: retailNumber !== null && Number.isFinite(retailNumber) ? retailNumber : null,
        price: priceNumber,
        copies: Math.max(1, Math.floor(Number(copies)) || 1),
      },
    ]);
    setCode("");
    setPrice("");
    setRetail("");
    setCopies("1");
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-xs font-semibold">
        Product code (optional, not printed)
        <input className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs font-semibold">
        Dep
        <input className={inputClass} value={dep} onChange={(e) => setDep(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs font-semibold">
        Retail Price ($)
        <input type="number" min={0} step="0.01" className={inputClass} value={retail} onChange={(e) => setRetail(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs font-semibold">
        A1LB Price ($)
        <input type="number" min={0} step="0.01" required className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs font-semibold">
        Copies
        <input type="number" min={1} className={inputClass} value={copies} onChange={(e) => setCopies(e.target.value)} />
      </label>
      <div className="flex items-end">
        <Button type="submit">
          <Plus size={14} aria-hidden /> Add label
        </Button>
      </div>
    </form>
  );
}

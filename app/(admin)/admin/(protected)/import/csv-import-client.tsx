"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { parsePalletCsv, palletTotals } from "@/lib/csv-parser";
import { formatPrice } from "@/lib/utils";
import { Upload, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { useImportCsvMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

export function CsvImportClient({ onImported }: { onImported?: () => void } = {}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ReturnType<typeof parsePalletCsv> | null>(null);
  const [importCsv, { isLoading: importing }] = useImportCsvMutation();
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".csv")) {
      setUploadError("Only .csv files are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File must be under 5 MB.");
      return;
    }
    setUploadError(null);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setPreview(parsePalletCsv(text));
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    if (!inputRef.current?.files?.[0]) return;
    setResult(null);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", inputRef.current.files[0]);

    try {
      const data = await importCsv(formData).unwrap();
      setResult(data);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
      toast.success(`Imported ${data.imported} ${data.imported === 1 ? "pallet" : "pallets"}!`);
      onImported?.();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Import failed. Please try again.");
      setUploadError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Upload area */}
      <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-10 text-center">
        <Upload size={36} className="text-[var(--muted-foreground)]" aria-hidden />
        <div>
          <p className="font-medium">Upload pallet manifest CSV</p>
          <p className="text-sm text-[var(--muted-foreground)]">Max 5 MB · .csv only</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="sr-only"
          id="csv-upload"
          onChange={handleFile}
        />
        <Button variant="outline" size="md" asChild>
          <label htmlFor="csv-upload" className="cursor-pointer">
            Choose File
          </label>
        </Button>
        {uploadError && (
          <p className="text-sm text-[var(--destructive)]">{uploadError}</p>
        )}
      </div>

      {/* Preview */}
      {preview && (
        <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-white p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-bold">Preview</h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                {preview.rows.length} rows · {preview.palletGroups.size} pallets
              </p>
            </div>
            <Button variant="primary" size="md" onClick={handleImport} disabled={importing}>
              {importing ? <><Loader2 size={14} className="animate-spin" /> Importing…</> : "Import Now"}
            </Button>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded bg-amber-50 border border-amber-200 p-3">
              <p className="text-xs font-semibold text-amber-800 mb-1">Warnings</p>
              <ul className="text-xs text-amber-700 space-y-0.5">
                {preview.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}

          {/* Pallet summaries */}
          <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border)]">
            {Array.from(preview.palletGroups.entries()).map(([id, rows]) => {
              const totals = palletTotals(rows);
              return (
                <div key={id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <span className="font-mono text-xs text-[var(--muted-foreground)]">{id}</span>
                  <span>{totals.unitCount} units</span>
                  <span>Retail: {formatPrice(totals.totalRetail)}</span>
                  <span className="font-bold text-[var(--accent)]">A1: {formatPrice(totals.totalA1)}</span>
                  <span className="text-[var(--navy-600)]">Save {totals.savingsPct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="flex items-center gap-3 rounded-[var(--radius)] bg-[var(--navy-50)] border border-[var(--navy-200)] p-4">
          <CheckCircle size={20} className="text-[var(--navy-700)] shrink-0" aria-hidden />
          <div>
            <p className="font-semibold text-[var(--navy-800)]">Import complete!</p>
            <p className="text-sm text-[var(--navy-700)]">{result.imported} pallets imported.</p>
            {result.errors.length > 0 && (
              <p className="text-xs text-[var(--red-700)] mt-1">{result.errors.length} skipped (already exist).</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

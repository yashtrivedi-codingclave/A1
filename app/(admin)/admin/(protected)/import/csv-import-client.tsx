"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { Upload, CheckCircle, Loader2, Download, FileSpreadsheet } from "lucide-react";
import { toast } from "react-toastify";
import { useImportCsvMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { parsePalletCsv, palletTotals, type RawRow } from "@/lib/csv-parser";
import { parseSpreadsheetClient } from "@/lib/client-spreadsheet";
import { rowsToCsvText } from "@/lib/spreadsheet";

type PreviewGroup = {
  palletId: string;
  rows: RawRow[];
  unitCount: number;
  totalRetail: number;
  totalA1: number;
  savingsPct: number;
};

type PreviewState = {
  rowCount: number;
  groups: PreviewGroup[];
  errors: string[];
};

export function CsvImportClient({ onImported }: { onImported?: () => void } = {}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [importCsv] = useImportCsvMutation();
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      setUploadError("Only Excel (.xlsx) or CSV (.csv) files are supported.");
      return;
    }
    if (file.size === 0) {
      setUploadError("The selected file is empty.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setUploadError("File must be under 50 MB.");
      return;
    }

    setSelectedFile(file);
    setUploadError(null);
    setResult(null);
    setPreview(null);
    setPreviewing(true);

    try {
      const { rows, errors: sheetErrors } = await parseSpreadsheetClient(file);
      if (sheetErrors.length && rows.length === 0) {
        setUploadError(sheetErrors[0]);
        toast.error(sheetErrors[0]);
        return;
      }

      const csvText = rowsToCsvText(rows);
      const { rows: parsedRows, palletGroups, errors: parseErrors } = parsePalletCsv(csvText);

      const groups: PreviewGroup[] = Array.from(palletGroups.entries()).map(([id, groupRows]) => {
        const totals = palletTotals(groupRows);
        return {
          palletId: id,
          rows: groupRows,
          unitCount: totals.unitCount,
          totalRetail: totals.totalRetail,
          totalA1: totals.totalA1,
          savingsPct: totals.savingsPct,
        };
      });

      setPreview({
        rowCount: parsedRows.length,
        groups,
        errors: [...sheetErrors, ...parseErrors],
      });
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Could not read pallet file.";
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setPreviewing(false);
    }
  }

  async function handleImport() {
    if (!preview || preview.groups.length === 0) return;
    setImporting(true);
    setResult(null);
    setUploadError(null);

    try {
      const chunkSize = 25;
      const chunks: Array<Array<{ palletId: string; rows: RawRow[] }>> = [];
      for (let i = 0; i < preview.groups.length; i += chunkSize) {
        chunks.push(
          preview.groups.slice(i, i + chunkSize).map((g) => ({ palletId: g.palletId, rows: g.rows })),
        );
      }

      let totalImported = 0;
      const skippedIds: string[] = [];

      for (let i = 0; i < chunks.length; i++) {
        const isLast = i === chunks.length - 1;
        setProgress({
          label: `Importing pallets batch ${i + 1}/${chunks.length}…`,
          pct: Math.round(((i + 0.5) / chunks.length) * 100),
        });

        const data = await importCsv({
          mode: "import",
          groups: chunks[i],
          finalize: isLast,
        }).unwrap();

        totalImported += data.imported;
        if (Array.isArray(data.errors)) skippedIds.push(...data.errors);
      }

      setProgress(null);
      setResult({ imported: totalImported, errors: skippedIds });
      setPreview(null);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
      toast.success(`Imported ${totalImported} ${totalImported === 1 ? "pallet" : "pallets"}!`);
      onImported?.();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Import failed. Please try again.");
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setImporting(false);
      setProgress(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Sample manifest guide */}
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--muted)]/50 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-[var(--navy-800)] shrink-0" aria-hidden />
            <div>
              <p className="text-sm font-semibold">Sample Pallet Manifest</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Required columns: <code>Item #</code>, <code>Pallet ID</code>, <code>Item Description</code>, <code>Qty</code>, <code>Retail Price</code>, <code>A1LB Price</code>.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/api/admin/import-csv?sample=xlsx" download>
                <Download size={13} aria-hidden /> Sample (.xlsx)
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/api/admin/import-csv?sample=csv" download>
                <Download size={13} aria-hidden /> Sample (.csv)
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* Upload area */}
      <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-8 text-center">
        <Upload size={32} className="text-[var(--muted-foreground)]" aria-hidden />
        <div>
          <p className="font-medium text-sm">
            {selectedFile ? selectedFile.name : "Upload pallet manifest Excel (.xlsx) or CSV (.csv)"}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">Max 50 MB · up to 5,000 rows · .xlsx or .csv</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv"
          className="sr-only"
          id="csv-upload"
          onChange={handleFile}
          disabled={previewing || importing}
        />
        <Button variant="navy" size="sm" asChild disabled={previewing || importing}>
          <label htmlFor="csv-upload" className="cursor-pointer">
            {previewing ? (
              <><Loader2 size={14} className="animate-spin" /> Reading file…</>
            ) : selectedFile ? (
              "Choose Different File"
            ) : (
              "Choose Excel / CSV"
            )}
          </label>
        </Button>
        {uploadError && (
          <p className="text-xs text-[var(--destructive)]">{uploadError}</p>
        )}
      </div>

      {progress && (
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-[var(--navy-700)]" />
              {progress.label}
            </span>
            <span>{progress.pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--muted)]">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${progress.pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Preview */}
      {preview && (
        <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm">Preview</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                {preview.rowCount} rows · {preview.groups.length} pallets
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleImport}
              disabled={importing || preview.groups.length === 0}
            >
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
            {preview.groups.map((g) => (
              <div key={g.palletId} className="py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm">
                <span className="font-mono text-xs text-[var(--muted-foreground)]">{g.palletId}</span>
                <span>{g.unitCount} units</span>
                <span>Retail: {formatPrice(g.totalRetail)}</span>
                <span className="font-bold text-[var(--accent)]">A1LB: {formatPrice(g.totalA1)}</span>
                <span className="text-[var(--navy-600)]">Save {g.savingsPct}%</span>
              </div>
            ))}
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

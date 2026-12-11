"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { Upload, CheckCircle, Loader2, Download, FileSpreadsheet } from "lucide-react";
import { toast } from "react-toastify";
import { useImportCsvMutation, usePreviewPalletSpreadsheetMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

type PreviewGroup = {
  palletId: string;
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
  const [previewPallet, { isLoading: previewing }] = usePreviewPalletSpreadsheetMutation();
  const [importCsv, { isLoading: importing }] = useImportCsvMutation();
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

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", "preview");

    try {
      const data = await previewPallet(formData).unwrap();
      setPreview(data);
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not read pallet file.");
      setUploadError(msg);
      toast.error(msg);
    }
  }

  async function handleImport() {
    if (!selectedFile) return;
    setResult(null);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("mode", "import");

    try {
      const data = await importCsv(formData).unwrap();
      setResult(data);
      setPreview(null);
      setSelectedFile(null);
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

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, CheckCircle, Loader2, Download, FileSpreadsheet, X } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatPrice } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useImportProductsSpreadsheetMutation,
  usePreviewProductsImportMutation,
} from "@/lib/services/api";
import type { ProductImportPreviewRow } from "@/app/api/admin/products/import/route";

type PreviewState = {
  rows: ProductImportPreviewRow[];
  newCategories: string[];
  errors: string[];
  totalRows: number;
};

type ImportResult = {
  imported: number;
  skipped: number;
  createdCategories: number;
  errors: string[];
};

export function ProductImportClient({ onImported }: { onImported?: () => void } = {}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [previewImport, { isLoading: previewing }] = usePreviewProductsImportMutation();
  const [runImport, { isLoading: importing }] = useImportProductsSpreadsheetMutation();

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
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File must be under 5 MB.");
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
      const data = await previewImport(formData).unwrap();
      setPreview(data);
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not read spreadsheet.");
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
      const data = await runImport(formData).unwrap();
      setResult(data);
      setPreview(null);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
      toast.success(`Imported ${data.imported} ${data.imported === 1 ? "product" : "products"}!`);
      onImported?.();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Import failed. Please try again.");
      setUploadError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Sample template & format guide */}
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--muted)]/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-[var(--navy-800)] shrink-0" aria-hidden />
            <div>
              <p className="text-sm font-semibold">Sample Sheet &amp; Columns</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Download a ready-to-fill sample, then upload your Excel (<code>.xlsx</code>) or CSV (<code>.csv</code>).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/api/admin/products/import?sample=xlsx" download>
                <Download size={13} aria-hidden /> Sample (.xlsx)
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/api/admin/products/import?sample=csv" download>
                <Download size={13} aria-hidden /> Sample (.csv)
              </a>
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded border border-[var(--border)] bg-white">
          <table className="w-full text-[11px]">
            <thead className="bg-[var(--muted)]/60 text-left text-[var(--muted-foreground)]">
              <tr>
                <th className="px-2.5 py-1.5 font-semibold">title *</th>
                <th className="px-2.5 py-1.5 font-semibold">category</th>
                <th className="px-2.5 py-1.5 font-semibold">retailPrice</th>
                <th className="px-2.5 py-1.5 font-semibold">A1LB Price *</th>
                <th className="px-2.5 py-1.5 font-semibold">qty</th>
                <th className="px-2.5 py-1.5 font-semibold">brand</th>
                <th className="px-2.5 py-1.5 font-semibold">condition</th>
                <th className="px-2.5 py-1.5 font-semibold">status</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-[var(--border)]">
                <td className="px-2.5 py-1.5 font-medium">Apple AirPods Pro (2nd Gen)</td>
                <td className="px-2.5 py-1.5">Electronics</td>
                <td className="px-2.5 py-1.5">249.00</td>
                <td className="px-2.5 py-1.5 font-semibold text-[var(--accent)]">129.00</td>
                <td className="px-2.5 py-1.5">6</td>
                <td className="px-2.5 py-1.5">Apple</td>
                <td className="px-2.5 py-1.5">NEW</td>
                <td className="px-2.5 py-1.5">ACTIVE</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-[var(--muted-foreground)]">
          Optional columns: <code>description</code>, <code>upc</code>, <code>model</code>, <code>slug</code>,{" "}
          <code>isFeatured</code>, <code>isClearance</code>, <code>imageUrl</code> (Cloudinary URL). Missing categories are created automatically.
        </p>
      </div>

      {/* Upload box */}
      <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-8 text-center">
        <Upload size={32} className="text-[var(--muted-foreground)]" aria-hidden />
        <div>
          <p className="font-medium text-sm">
            {selectedFile ? selectedFile.name : "Select Excel (.xlsx) or CSV (.csv) file"}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">Max 5 MB · .xlsx or .csv</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv"
          className="sr-only"
          id="products-sheet-upload"
          onChange={handleFile}
          disabled={previewing || importing}
        />
        <Button variant="navy" size="sm" asChild disabled={previewing || importing}>
          <label htmlFor="products-sheet-upload" className="cursor-pointer">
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
          <p className="text-xs font-medium text-[var(--destructive)]">{uploadError}</p>
        )}
      </div>

      {/* Preview table */}
      {preview && (
        <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm">Preview ({preview.rows.length} valid products)</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                {preview.totalRows} total rows read
                {preview.newCategories.length > 0
                  ? ` · ${preview.newCategories.length} new ${preview.newCategories.length === 1 ? "category" : "categories"} will be created (${preview.newCategories.join(", ")})`
                  : ""}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleImport}
              disabled={importing || preview.rows.filter((r) => !r.willSkip).length === 0}
            >
              {importing ? (
                <><Loader2 size={14} className="animate-spin" /> Importing…</>
              ) : (
                `Import ${preview.rows.filter((r) => !r.willSkip).length} Products`
              )}
            </Button>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded bg-amber-50 border border-amber-200 p-2.5">
              <p className="text-xs font-semibold text-amber-800 mb-1">
                Warnings ({preview.errors.length})
              </p>
              <ul className="text-xs text-amber-700 space-y-0.5 max-h-24 overflow-y-auto">
                {preview.errors.slice(0, 10).map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {preview.rows.length > 0 && (
            <div className="max-h-60 overflow-auto rounded border border-[var(--border)]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-[var(--muted)] text-left text-[var(--muted-foreground)]">
                  <tr>
                    <th className="px-2.5 py-2">#</th>
                    <th className="px-2.5 py-2">Product</th>
                    <th className="px-2.5 py-2">Category</th>
                    <th className="px-2.5 py-2">Retail</th>
                    <th className="px-2.5 py-2">A1LB Price</th>
                    <th className="px-2.5 py-2">Qty</th>
                    <th className="px-2.5 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {preview.rows.slice(0, 50).map((row) => (
                    <tr key={row.rowNumber} className={row.willSkip ? "opacity-50 bg-red-50/40" : ""}>
                      <td className="px-2.5 py-1.5 text-[var(--muted-foreground)]">{row.rowNumber}</td>
                      <td className="px-2.5 py-1.5 font-medium max-w-[200px] truncate">{row.title}</td>
                      <td className="px-2.5 py-1.5">
                        {row.category}
                        {row.isNewCategory && (
                          <span className="ml-1 rounded bg-blue-50 px-1 py-0.5 text-[10px] font-semibold text-blue-700">
                            new
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5">{formatPrice(row.retailPrice)}</td>
                      <td className="px-2.5 py-1.5 font-semibold text-[var(--accent)]">
                        {formatPrice(row.a1Price)}
                      </td>
                      <td className="px-2.5 py-1.5">{row.qty}</td>
                      <td className="px-2.5 py-1.5">{row.willSkip ? "SKIP" : row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.rows.length > 50 && (
                <p className="px-3 py-1.5 text-[11px] text-[var(--muted-foreground)] bg-[var(--muted)]/40">
                  Showing first 50 of {preview.rows.length} rows. All valid rows will be imported.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Result banner */}
      {result && (
        <div className="flex items-start gap-3 rounded-[var(--radius)] bg-[var(--navy-50)] border border-[var(--navy-200)] p-4">
          <CheckCircle size={20} className="text-[var(--navy-700)] shrink-0 mt-0.5" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold text-[var(--navy-800)]">Products imported!</p>
            <p className="text-[var(--navy-700)]">
              {result.imported} {result.imported === 1 ? "product" : "products"} listed
              {result.createdCategories > 0 ? ` · ${result.createdCategories} new categories added` : ""}
              {result.skipped > 0 ? ` · ${result.skipped} skipped` : ""}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductImportButton({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Upload size={14} aria-hidden /> Import Excel / CSV
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} maxWidthClass="max-w-2xl">
        <div className="flex flex-col flex-1 min-h-0">
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <div>
              <h3 className="font-bold text-sm sm:text-base">Import Products from Excel / CSV</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Upload your spreadsheet to bulk-list products on the store.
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
            <ProductImportClient />
          </div>
        </div>
      </Modal>
    </>
  );
}


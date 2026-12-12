"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, CheckCircle, Loader2, Download, FileSpreadsheet, ImagePlus, Info, X } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatPrice } from "@/lib/utils";
import {
  MAX_IMAGES_PER_PRODUCT,
  parseProductSpreadsheetRows,
  slugifyText,
  importTitleKey,
  type ParsedProductRow,
} from "@/lib/product-import";
import {
  getCloudinarySignature,
  parseSpreadsheetClient,
  uploadBlobDirectToCloudinary,
  type EmbeddedClientImage,
} from "@/lib/client-spreadsheet";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useImportProductsSpreadsheetMutation,
  usePreviewProductsImportMutation,
} from "@/lib/services/api";
import type { JsonProductRowInput, ProductImportPreviewRow } from "@/app/api/admin/products/import/route";

type PreviewState = {
  rows: ProductImportPreviewRow[];
  parsedProducts: ParsedProductRow[];
  embeddedImagesByRow: Map<number, EmbeddedClientImage[]>;
  newCategories: string[];
  errors: string[];
  totalRows: number;
};

type ImportResult = {
  imported: number;
  skipped: number;
  createdCategories: number;
  uploadedImages: number;
  errors: string[];
};

export function ProductImportClient({ onImported }: { onImported?: () => void } = {}) {
  const router = useRouter();
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const imagesInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localImages, setLocalImages] = useState<File[]>([]);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [previewImport] = usePreviewProductsImportMutation();
  const [runImportBatch] = useImportProductsSpreadsheetMutation();

  async function buildClientPreview(sheetFile: File, attachedImages: File[]) {
    setPreviewing(true);
    setUploadError(null);
    setResult(null);
    setPreview(null);

    try {
      const { rows: rawRows, embeddedImagesByRow, errors: sheetErrors } =
        await parseSpreadsheetClient(sheetFile);

      if (sheetErrors.length && rawRows.length === 0) {
        setUploadError(sheetErrors[0]);
        toast.error(sheetErrors[0]);
        return;
      }

      const { products: parsedProducts, errors: parseErrors } = parseProductSpreadsheetRows(rawRows);
      const allErrors = [...sheetErrors, ...parseErrors];

      const localByName = new Map<string, File>();
      for (const img of attachedImages) {
        localByName.set(img.name.trim().toLowerCase(), img);
      }

      // Check existing categories, explicit codes & explicit slugs in one lightweight JSON request
      const candidateSlugs = [...new Set(parsedProducts.map((p) => p.slug ?? slugifyText(p.title)))].filter(Boolean);
      const explicitCodes = [...new Set(parsedProducts.map((p) => p.productCode).filter((c): c is string => Boolean(c)))];
      const checkJson = await previewImport({
        mode: "preview",
        slugs: candidateSlugs,
        titles: parsedProducts.map((p) => p.title),
        productCodes: explicitCodes,
      }).unwrap();

      const existingCategoryMap = checkJson?.existingCategories ?? {};
      const existingSlugSet = new Set(checkJson?.existingSlugs ?? []);
      const existingCodeSet = new Set(checkJson?.existingCodes ?? []);
      const existingTitles = new Set(checkJson?.existingTitles ?? []);
      const newCategoryNames: string[] = [];
      const seenNewCats = new Set<string>();

      const previewRows: ProductImportPreviewRow[] = parsedProducts.map((item) => {
        const catKey = item.category.trim().toLowerCase();
        const existingCatName = existingCategoryMap[catKey];
        const isNewCategory = !existingCatName;

        const urlImageCount = item.imageRefs.filter((r) => r.kind === "url").length;
        const filenameRefs = item.imageRefs.filter((r) => r.kind === "filename");
        const matchedLocal = filenameRefs.filter((r) => localByName.has(r.value.toLowerCase()));
        const missingFilenames = filenameRefs
          .filter((r) => !localByName.has(r.value.toLowerCase()))
          .map((r) => r.value);
        const embeddedImageCount = embeddedImagesByRow.get(item.rowNumber)?.length ?? 0;

        if (missingFilenames.length > 0) {
          allErrors.push(
            `Row ${item.rowNumber} ("${item.title}"): local file(s) not attached yet: ${missingFilenames.join(", ")}`,
          );
        }

        const slug = item.slug ?? slugifyText(item.title);
        const titleKey = importTitleKey(item.title);
        const titleTaken = existingTitles.has(titleKey);
        const explicitSlugTaken = !slug || existingSlugSet.has(slug);
        const explicitCodeConflict = Boolean(item.productCode && existingCodeSet.has(item.productCode));
        const willSkip = titleTaken || explicitSlugTaken || explicitCodeConflict;
        if (!willSkip) {
          existingTitles.add(titleKey);
          existingSlugSet.add(slug);
          if (item.productCode) existingCodeSet.add(item.productCode);
          if (isNewCategory && !seenNewCats.has(catKey)) {
            seenNewCats.add(catKey);
            newCategoryNames.push(item.category);
          }
        }

        const warning = explicitCodeConflict
          ? `Code "${item.productCode}" already exists — skipped.`
          : explicitSlugTaken
            ? "Slug is empty or already exists — skipped."
            : titleTaken
              ? "Title already exists — skipped."
              : missingFilenames.length > 0
              ? `Missing local photo(s): ${missingFilenames.join(", ")}`
              : undefined;

        return {
          rowNumber: item.rowNumber,
          productCode: item.productCode ?? "Auto",
          title: item.title,
          category: existingCatName ?? item.category,
          isNewCategory,
          retailPrice: item.retailPrice,
          a1Price: item.a1Price,
          qty: item.qty,
          brand: item.brand,
          condition: item.condition,
          status: item.status,
          imageCount: Math.min(MAX_IMAGES_PER_PRODUCT, urlImageCount + matchedLocal.length + embeddedImageCount),
          urlImageCount,
          localImageCount: matchedLocal.length,
          embeddedImageCount,
          willSkip,
          warning,
        };
      });

      setPreview({
        rows: previewRows,
        parsedProducts,
        embeddedImagesByRow,
        newCategories: newCategoryNames,
        errors: allErrors,
        totalRows: rawRows.length,
      });
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not read spreadsheet.");
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setPreviewing(false);
    }
  }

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
    await buildClientPreview(file, localImages);
  }

  async function handleLocalImages(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.size > 0);
    if (!picked.length) return;
    setLocalImages(picked);
    if (selectedFile) {
      await buildClientPreview(selectedFile, picked);
    }
  }

  async function handleImport() {
    if (!selectedFile || !preview) return;
    setImporting(true);
    setResult(null);
    setUploadError(null);

    try {
      const activeProducts = preview.parsedProducts.filter(
        (item, idx) => !preview.rows[idx]?.willSkip,
      );
      if (activeProducts.length === 0) {
        throw new Error("No valid non-duplicate products to import.");
      }

      const localByName = new Map<string, File>();
      for (const img of localImages) {
        localByName.set(img.name.trim().toLowerCase(), img);
      }

      // Collect any direct binary uploads (attached local photos + embedded Excel cell images)
      type DirectUploadJob = {
        key: string;
        blob: Blob;
        filename: string;
      };
      const directJobs = new Map<string, DirectUploadJob>();

      for (const item of activeProducts) {
        for (const ref of item.imageRefs) {
          if (ref.kind === "filename") {
            const lower = ref.value.toLowerCase();
            const fileObj = localByName.get(lower);
            if (fileObj && !directJobs.has(`local:${lower}`)) {
              directJobs.set(`local:${lower}`, {
                key: `local:${lower}`,
                blob: fileObj,
                filename: fileObj.name,
              });
            }
          }
        }
        const embedded = preview.embeddedImagesByRow.get(item.rowNumber) ?? [];
        embedded.forEach((emb, idx) => {
          const embKey = `emb:${item.rowNumber}:${idx}`;
          directJobs.set(embKey, {
            key: embKey,
            blob: emb.blob,
            filename: `${slugifyText(item.title)}-${idx + 1}.${emb.extension}`,
          });
        });
      }

      const uploadedDirectUrls = new Map<string, string>();
      const collectedErrors: string[] = [];
      let totalUploadedImages = 0;

      if (directJobs.size > 0) {
        setProgress({ label: `Preparing ${directJobs.size} photo uploads…`, pct: 5 });
        const signature = await getCloudinarySignature();
        const jobs = Array.from(directJobs.values());
        let doneJobs = 0;

        for (let offset = 0; offset < jobs.length; offset += 4) {
          const slice = jobs.slice(offset, offset + 4);
          await Promise.all(
            slice.map(async (job) => {
              try {
                const url = await uploadBlobDirectToCloudinary(job.blob, job.filename, signature);
                uploadedDirectUrls.set(job.key, url);
                totalUploadedImages++;
              } catch (err) {
                collectedErrors.push(err instanceof Error ? err.message : `Upload failed for ${job.filename}`);
              } finally {
                doneJobs++;
                const pct = Math.max(5, Math.round((doneJobs / jobs.length) * 35));
                setProgress({ label: `Uploading photos to Cloudinary (${doneJobs}/${jobs.length})…`, pct });
              }
            }),
          );
        }
      }

      // Build JSON rows ready for chunked submission
      const jsonRows: JsonProductRowInput[] = activeProducts.map((item) => {
        const imageUrls: string[] = [];

        for (const ref of item.imageRefs) {
          if (imageUrls.length >= MAX_IMAGES_PER_PRODUCT) break;
          if (ref.kind === "url") {
            imageUrls.push(ref.value);
          } else {
            const url = uploadedDirectUrls.get(`local:${ref.value.toLowerCase()}`);
            if (url) imageUrls.push(url);
            else collectedErrors.push(`Row ${item.rowNumber} ("${item.title}"): local image "${ref.value}" missing.`);
          }
        }

        const embedded = preview.embeddedImagesByRow.get(item.rowNumber) ?? [];
        for (let idx = 0; idx < embedded.length && imageUrls.length < MAX_IMAGES_PER_PRODUCT; idx++) {
          const url = uploadedDirectUrls.get(`emb:${item.rowNumber}:${idx}`);
          if (url) imageUrls.push(url);
        }

        return {
          rowNumber: item.rowNumber,
          productCode: item.productCode,
          title: item.title,
          slug: item.slug,
          category: item.category,
          subcategory: item.subcategory,
          retailPrice: item.retailPrice,
          a1Price: item.a1Price,
          qty: item.qty,
          brand: item.brand,
          model: item.model,
          upc: item.upc,
          tcin: item.tcin,
          condition: item.condition,
          status: item.status,
          description: item.description,
          isFeatured: item.isFeatured,
          isNewArrival: item.isNewArrival,
          isClearance: item.isClearance,
          isDealOfDay: item.isDealOfDay,
          seoTitle: item.seoTitle,
          seoDesc: item.seoDesc,
          imageUrls,
        };
      });

      // Stream in compact chunks so Vercel neither hits 4.5 MB payload nor 60s timeout
      const chunks: JsonProductRowInput[][] = [];
      let cursor = 0;
      while (cursor < jsonRows.length) {
        const probeSlice = jsonRows.slice(cursor, cursor + 20);
        const hasExternalUrls = probeSlice.some((r) =>
          r.imageUrls.some((u) => !isCloudinaryImageUrl(u)),
        );
        const step = hasExternalUrls ? 20 : 150;
        chunks.push(jsonRows.slice(cursor, cursor + step));
        cursor += step;
      }

      let batchId: string | null = null;
      let totalImported = 0;
      let totalSkipped = 0;
      let totalCreatedCategories = 0;
      const basePct = directJobs.size > 0 ? 35 : 0;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const isLast = i === chunks.length - 1;
        const pct = basePct + Math.round(((i + 0.5) / chunks.length) * (100 - basePct));
        setProgress({
          label: `Importing batch ${i + 1}/${chunks.length} (${totalImported}/${jsonRows.length} products)…`,
          pct,
        });

        const data = await runImportBatch({
          mode: "import",
          filename: selectedFile.name,
          totalRows: preview.totalRows,
          batchId,
          finalize: isLast,
          rows: chunk,
        }).unwrap();

        if (data.batchId) batchId = data.batchId;
        totalImported += data.imported ?? 0;
        totalSkipped += data.skipped ?? 0;
        totalCreatedCategories += data.createdCategories ?? 0;
        totalUploadedImages += data.uploadedImages ?? 0;
        if (Array.isArray(data.errors)) collectedErrors.push(...data.errors);
      }

      setProgress(null);
      setResult({
        imported: totalImported,
        skipped: totalSkipped,
        createdCategories: totalCreatedCategories,
        uploadedImages: totalUploadedImages,
        errors: collectedErrors,
      });
      setPreview(null);
      setSelectedFile(null);
      setLocalImages([]);
      if (sheetInputRef.current) sheetInputRef.current.value = "";
      if (imagesInputRef.current) imagesInputRef.current.value = "";
      router.refresh();
      toast.success(
        `Imported ${totalImported} ${totalImported === 1 ? "product" : "products"}` +
          (totalUploadedImages ? ` with ${totalUploadedImages} Cloudinary image${totalUploadedImages === 1 ? "" : "s"}` : "") +
          "!",
      );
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
      {/* Sample template & format guide */}
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--muted)]/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-[var(--navy-800)] shrink-0" aria-hidden />
            <div>
              <p className="text-sm font-semibold">Sample Sheet &amp; Image Format</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Download a sample sheet, fill product rows &amp; image links, and upload <code>.xlsx</code> or <code>.csv</code>.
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
                <th className="px-2.5 py-1.5 font-semibold">productCode</th>
                <th className="px-2.5 py-1.5 font-semibold">title *</th>
                <th className="px-2.5 py-1.5 font-semibold">category</th>
                <th className="px-2.5 py-1.5 font-semibold">retailPrice</th>
                <th className="px-2.5 py-1.5 font-semibold">A1LB Price *</th>
                <th className="px-2.5 py-1.5 font-semibold">qty</th>
                <th className="px-2.5 py-1.5 font-semibold">brand</th>
                <th className="px-2.5 py-1.5 font-semibold">condition</th>
                <th className="px-2.5 py-1.5 font-semibold">images (comma separated)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-[var(--border)]">
                <td className="px-2.5 py-1.5 font-mono text-[10px] text-[var(--muted-foreground)]">Auto / A1LB-...</td>
                <td className="px-2.5 py-1.5 font-medium">Apple AirPods Pro</td>
                <td className="px-2.5 py-1.5">Electronics</td>
                <td className="px-2.5 py-1.5">249.00</td>
                <td className="px-2.5 py-1.5 font-semibold text-[var(--accent)]">129.00</td>
                <td className="px-2.5 py-1.5">6</td>
                <td className="px-2.5 py-1.5">Apple</td>
                <td className="px-2.5 py-1.5">NEW</td>
                <td className="px-2.5 py-1.5 font-mono text-[10px]">https://.../1.jpg, https://.../2.jpg</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-[var(--muted-foreground)]">
          Put multiple image URLs separated by comma <code>,</code> in <code>images</code> (automatically uploaded to Cloudinary), paste images directly into Excel rows, or attach local files below. Also supports{" "}
          <code>subcategory</code>, <code>description</code>, <code>model</code>, <code>upc</code>, <code>status</code>, <code>isFeatured</code>, <code>isNewArrival</code>, <code>isClearance</code>.
        </p>

        {/* Image resolution, dimension & upload limits */}
        <div className="rounded border border-[var(--border)] bg-white p-3 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
            <Info size={14} className="text-[var(--navy-700)] shrink-0" aria-hidden />
            <span>Image Dimensions &amp; Upload Limits</span>
          </div>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 text-[11px] text-[var(--muted-foreground)]">
            <li>
              <strong className="text-[var(--foreground)]">Recommended Size:</strong> 1000 × 1000 px (1:1 square) or 1200 × 900 px (4:3)
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Minimum Resolution:</strong> 600 × 600 px (keep product centered)
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Image Formats:</strong> JPG, PNG, WebP, AVIF, GIF · max 10 MB/image · up to 10/product
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Sheet Limits:</strong> Max 50 MB file size · up to 5,000 rows (auto-chunked)
            </li>
          </ul>
        </div>
      </div>

      {/* Upload box + optional local photos */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-6 text-center">
          <Upload size={28} className="text-[var(--muted-foreground)]" aria-hidden />
          <div>
            <p className="font-medium text-sm truncate max-w-[240px]">
              {selectedFile ? selectedFile.name : "1. Excel (.xlsx) or CSV (.csv)"}
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">Max 50 MB · up to 5,000 rows</p>
          </div>
          <input
            ref={sheetInputRef}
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
                <><Loader2 size={14} className="animate-spin" /> Reading…</>
              ) : selectedFile ? (
                "Change Sheet"
              ) : (
                "Choose Excel / CSV"
              )}
            </label>
          </Button>
        </div>

        <div className="flex flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-6 text-center">
          <ImagePlus size={28} className="text-[var(--muted-foreground)]" aria-hidden />
          <div>
            <p className="font-medium text-sm">
              {localImages.length > 0
                ? `${localImages.length} local photo${localImages.length === 1 ? "" : "s"} selected`
                : "2. Local Photos (Optional)"}
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">
              For filenames like <code>drill.jpg</code> · min 600×600 px (recommended 1000×1000 px)
            </p>
          </div>
          <input
            ref={imagesInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.avif,.gif"
            multiple
            className="sr-only"
            id="products-local-images"
            onChange={handleLocalImages}
            disabled={previewing || importing}
          />
          <Button variant="outline" size="sm" asChild disabled={previewing || importing}>
            <label htmlFor="products-local-images" className="cursor-pointer">
              {localImages.length > 0 ? "Change Photos" : "Attach Photos"}
            </label>
          </Button>
        </div>
      </div>

      {uploadError && (
        <p className="text-xs font-medium text-[var(--destructive)]">{uploadError}</p>
      )}

      {/* Progress bar during direct Cloudinary upload & chunked batch import */}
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

      {/* Preview table */}
      {preview && (
        <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm">Review before uploading</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                {preview.rows.filter((r) => !r.willSkip).length} to add
                {" · "}{preview.rows.filter((r) => r.willSkip).length} to skip
                {" · "}{preview.totalRows - preview.rows.length} invalid rows
                {" · "}{preview.errors.length} issues to review
                {preview.newCategories.length > 0
                  ? ` · ${preview.newCategories.length} new ${preview.newCategories.length === 1 ? "category" : "categories"} (${preview.newCategories.join(", ")})`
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
                `Upload ${preview.rows.filter((r) => !r.willSkip).length} Products`
              )}
            </Button>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded bg-amber-50 border border-amber-200 p-2.5">
              <p className="text-xs font-semibold text-amber-800 mb-1">
                Errors and warnings ({preview.errors.length})
              </p>
              <ul className="text-xs text-amber-700 space-y-0.5 max-h-24 overflow-y-auto">
                {preview.errors.map((err, idx) => (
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
                    <th className="px-2.5 py-2">Code</th>
                    <th className="px-2.5 py-2">Product</th>
                    <th className="px-2.5 py-2">Category</th>
                    <th className="px-2.5 py-2">Retail</th>
                    <th className="px-2.5 py-2">A1LB Price</th>
                    <th className="px-2.5 py-2">Qty</th>
                    <th className="px-2.5 py-2">Images</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {preview.rows.slice(0, 50).map((row) => (
                    <tr key={row.rowNumber} className={row.willSkip ? "opacity-50 bg-red-50/40" : ""}>
                      <td className="px-2.5 py-1.5 text-[var(--muted-foreground)]">{row.rowNumber}</td>
                      <td className="px-2.5 py-1.5 font-mono text-[10px] text-[var(--navy-700)]">{row.productCode ?? "Auto"}</td>
                      <td className="px-2.5 py-1.5 font-medium max-w-[180px] truncate">{row.title}</td>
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
                      <td className="px-2.5 py-1.5">
                        {row.imageCount > 0 ? (
                          <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                            {row.imageCount} ready
                          </span>
                        ) : (
                          <span className="text-[var(--muted-foreground)]">—</span>
                        )}
                      </td>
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
          <div className="text-sm space-y-1">
            <p className="font-semibold text-[var(--navy-800)]">Products imported!</p>
            <p className="text-[var(--navy-700)]">
              {result.imported} {result.imported === 1 ? "product" : "products"} listed ·{" "}
              {result.uploadedImages} image{result.uploadedImages === 1 ? "" : "s"} uploaded to Cloudinary
              {result.createdCategories > 0 ? ` · ${result.createdCategories} new categories added` : ""}
              {result.skipped > 0 ? ` · ${result.skipped} skipped` : ""}.
            </p>
            {result.errors.length > 0 && (
              <ul className="text-xs text-amber-800 list-disc list-inside max-h-24 overflow-y-auto pt-1">
                {result.errors.slice(0, 8).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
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
                Upload your spreadsheet (up to 50 MB / 5,000 rows) with comma-separated image links.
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

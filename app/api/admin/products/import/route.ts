import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { uploadImageUrlToCloudinary, uploadToCloudinary } from "@/lib/cloudinary";
import {
  buildSampleCsvText,
  buildSampleWorkbookBuffer,
  MAX_SPREADSHEET_BYTES,
  MAX_SPREADSHEET_ROWS,
  parseSpreadsheetBuffer,
} from "@/lib/spreadsheet";
import {
  MAX_IMAGES_PER_PRODUCT,
  parseProductSpreadsheetRows,
  PRODUCT_SAMPLE_HEADERS,
  PRODUCT_SAMPLE_ROWS,
  slugifyText,
} from "@/lib/product-import";

export const maxDuration = 60;

export type ProductImportPreviewRow = {
  rowNumber: number;
  title: string;
  category: string;
  isNewCategory: boolean;
  retailPrice: number;
  a1Price: number;
  qty: number;
  brand: string | null;
  condition: string | null;
  status: string;
  imageCount: number;
  urlImageCount: number;
  localImageCount: number;
  embeddedImageCount: number;
  willSkip?: boolean;
  warning?: string;
};

const LOCAL_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "avif", "gif"];
const MAX_LOCAL_IMAGE_BYTES = 10 * 1024 * 1024;

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = new URL(req.url).searchParams.get("sample")?.toLowerCase() === "csv" ? "csv" : "xlsx";

  if (format === "csv") {
    const csv = buildSampleCsvText(PRODUCT_SAMPLE_HEADERS, PRODUCT_SAMPLE_ROWS);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="products-import-sample.csv"',
      },
    });
  }

  const buffer = await buildSampleWorkbookBuffer(
    "Products Sample",
    PRODUCT_SAMPLE_HEADERS,
    PRODUCT_SAMPLE_ROWS,
  );
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="products-import-sample.xlsx"',
    },
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  let filename = "import.xlsx";
  let mode: "preview" | "import" = "import";
  let arrayBuffer: ArrayBuffer;
  const localImagesByName = new Map<string, File>();

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawMode = formData.get("mode");
    if (rawMode === "preview") mode = "preview";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an Excel (.xlsx) or CSV (.csv) file." }, { status: 400 });
    }
    filename = file.name || filename;
    if (!/\.(xlsx|csv)$/i.test(filename)) {
      return NextResponse.json({ error: "Only .xlsx and .csv files are supported." }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "The uploaded file is empty." }, { status: 400 });
    }
    if (file.size > MAX_SPREADSHEET_BYTES) {
      return NextResponse.json({ error: "File must be under 50 MB." }, { status: 400 });
    }
    arrayBuffer = await file.arrayBuffer();

    for (const entry of formData.getAll("localImages")) {
      if (entry instanceof File && entry.size > 0 && entry.size <= MAX_LOCAL_IMAGE_BYTES) {
        localImagesByName.set(entry.name.trim().toLowerCase(), entry);
      }
    }
  } catch {
    return NextResponse.json({ error: "Failed to read uploaded file." }, { status: 400 });
  }

  const { rows: rawRows, embeddedImagesByRow, errors: sheetErrors } = await parseSpreadsheetBuffer(
    arrayBuffer,
    filename,
  );
  if (sheetErrors.length && rawRows.length === 0) {
    return NextResponse.json({ error: sheetErrors[0] }, { status: 400 });
  }
  if (rawRows.length > MAX_SPREADSHEET_ROWS) {
    return NextResponse.json(
      { error: `Too many rows (${rawRows.length}). Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per upload.` },
      { status: 400 },
    );
  }

  const { products: parsedProducts, errors: parseErrors } = parseProductSpreadsheetRows(rawRows);
  const allErrors = [...sheetErrors, ...parseErrors];

  const [existingCategories, existingProducts] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.product.findMany({ select: { slug: true } }),
  ]);

  const categoryByKey = new Map<string, { id: string; name: string }>();
  const usedCategorySlugs = new Set<string>();
  for (const cat of existingCategories) {
    categoryByKey.set(cat.name.trim().toLowerCase(), cat);
    categoryByKey.set(cat.slug.trim().toLowerCase(), cat);
    usedCategorySlugs.add(cat.slug.toLowerCase());
  }

  const usedProductSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()));
  const newCategoryNames: string[] = [];
  const plannedNewCatKeys = new Set<string>();

  const previewRows: ProductImportPreviewRow[] = parsedProducts.map((item) => {
    const catKey = item.category.trim().toLowerCase();
    const matchedCat = categoryByKey.get(catKey);
    const isNewCategory = !matchedCat;
    if (isNewCategory && !plannedNewCatKeys.has(catKey)) {
      plannedNewCatKeys.add(catKey);
      newCategoryNames.push(item.category);
    }

    const urlImageCount = item.imageRefs.filter((r) => r.kind === "url").length;
    const filenameRefs = item.imageRefs.filter((r) => r.kind === "filename");
    const matchedLocal = filenameRefs.filter((r) => localImagesByName.has(r.value.toLowerCase()));
    const missingFilenames = filenameRefs
      .filter((r) => !localImagesByName.has(r.value.toLowerCase()))
      .map((r) => r.value);
    const embeddedImageCount = embeddedImagesByRow.get(item.rowNumber)?.length ?? 0;

    if (missingFilenames.length > 0 && mode === "preview") {
      allErrors.push(
        `Row ${item.rowNumber} ("${item.title}"): local file(s) not attached yet: ${missingFilenames.join(", ")}`,
      );
    }

    const explicitSlugTaken = Boolean(item.slug && usedProductSlugs.has(item.slug.toLowerCase()));
    const warning = explicitSlugTaken
      ? `Slug "${item.slug}" already exists — skipped.`
      : missingFilenames.length > 0
        ? `Missing local photo(s): ${missingFilenames.join(", ")}`
        : undefined;

    return {
      rowNumber: item.rowNumber,
      title: item.title,
      category: matchedCat?.name ?? item.category,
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
      willSkip: explicitSlugTaken,
      warning,
    };
  });

  if (mode === "preview") {
    return NextResponse.json({
      rows: previewRows,
      newCategories: newCategoryNames,
      errors: allErrors,
      totalRows: rawRows.length,
    });
  }

  if (parsedProducts.length === 0) {
    return NextResponse.json(
      { error: allErrors[0] ?? "No valid product rows found in the uploaded file." },
      { status: 400 },
    );
  }

  // Create missing categories before inserting products
  let createdCategories = 0;
  for (const name of newCategoryNames) {
    const key = name.trim().toLowerCase();
    if (categoryByKey.has(key)) continue;

    const baseSlug = slugifyText(name);
    let slug = baseSlug;
    let suffix = 2;
    while (usedCategorySlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    usedCategorySlugs.add(slug);

    const created = await prisma.category.create({
      data: { name: name.trim(), slug, isActive: true },
      select: { id: true, name: true, slug: true },
    });
    categoryByKey.set(key, created);
    categoryByKey.set(slug, created);
    createdCategories++;
  }

  const batch = await prisma.importBatch.create({
    data: {
      filename,
      rowCount: rawRows.length,
      itemCount: parsedProducts.length,
      status: "PROCESSING",
      createdById: session.user.id,
    },
    select: { id: true },
  });

  // Deduplicate uploads within the same batch
  const urlUploadCache = new Map<string, Promise<string | null>>();
  const localUploadCache = new Map<string, Promise<string | null>>();
  let uploadedImagesCount = 0;

  function resolveUrlUpload(url: string, rowNumber: number, title: string): Promise<string | null> {
    const existingPromise = urlUploadCache.get(url);
    if (existingPromise) return existingPromise;

    const task = uploadImageUrlToCloudinary(url, {
      folder: "a1liquidation/products",
      filenameHint: slugifyText(title),
    })
      .then((cloudinaryUrl) => {
        uploadedImagesCount++;
        return cloudinaryUrl;
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Image upload failed";
        allErrors.push(`Row ${rowNumber} ("${title}"): ${msg}`);
        return null;
      });

    urlUploadCache.set(url, task);
    return task;
  }

  function resolveLocalFileUpload(fileKey: string, fileObj: File, rowNumber: number, title: string): Promise<string | null> {
    const existingPromise = localUploadCache.get(fileKey);
    if (existingPromise) return existingPromise;

    const task = fileObj
      .arrayBuffer()
      .then((buf) =>
        uploadToCloudinary(Buffer.from(buf), {
          folder: "a1liquidation/products",
          filename: fileObj.name,
          imageFormats: LOCAL_IMAGE_FORMATS,
        }),
      )
      .then((res) => {
        uploadedImagesCount++;
        return res.url;
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Local image upload failed";
        allErrors.push(`Row ${rowNumber} ("${title}"): ${msg}`);
        return null;
      });

    localUploadCache.set(fileKey, task);
    return task;
  }

  let imported = 0;
  let skipped = 0;

  type PreparedProduct = {
    item: (typeof parsedProducts)[number];
    uniqueSlug: string;
    categoryId: string;
  };
  const prepared: PreparedProduct[] = [];

  for (const item of parsedProducts) {
    if (item.slug && usedProductSlugs.has(item.slug.toLowerCase())) {
      skipped++;
      allErrors.push(`Row ${item.rowNumber} ("${item.title}"): slug "${item.slug}" already exists — skipped.`);
      continue;
    }

    const baseSlug = item.slug ?? slugifyText(item.title);
    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (usedProductSlugs.has(uniqueSlug.toLowerCase())) {
      uniqueSlug = `${baseSlug}-${suffix++}`;
    }
    usedProductSlugs.add(uniqueSlug.toLowerCase());

    const cat = categoryByKey.get(item.category.trim().toLowerCase());
    if (!cat) {
      skipped++;
      allErrors.push(`Row ${item.rowNumber} ("${item.title}"): could not resolve category.`);
      continue;
    }

    prepared.push({ item, uniqueSlug, categoryId: cat.id });
  }

  async function processOneProduct({ item, uniqueSlug, categoryId }: PreparedProduct) {
    // Upload all comma-separated image URLs, matched local files, and embedded Excel images
    const imageTasks: Array<Promise<string | null>> = [];

    for (const ref of item.imageRefs) {
      if (imageTasks.length >= MAX_IMAGES_PER_PRODUCT) break;
      if (ref.kind === "url") {
        imageTasks.push(resolveUrlUpload(ref.value, item.rowNumber, item.title));
      } else {
        const key = ref.value.toLowerCase();
        const fileObj = localImagesByName.get(key);
        if (fileObj) {
          imageTasks.push(resolveLocalFileUpload(key, fileObj, item.rowNumber, item.title));
        } else {
          allErrors.push(`Row ${item.rowNumber} ("${item.title}"): local image "${ref.value}" was not attached.`);
        }
      }
    }

    const embedded = embeddedImagesByRow.get(item.rowNumber) ?? [];
    for (let idx = 0; idx < embedded.length && imageTasks.length < MAX_IMAGES_PER_PRODUCT; idx++) {
      const emb = embedded[idx];
      imageTasks.push(
        uploadToCloudinary(emb.buffer, {
          folder: "a1liquidation/products",
          filename: `${uniqueSlug}-${idx + 1}.${emb.extension}`,
          imageFormats: LOCAL_IMAGE_FORMATS,
        })
          .then((res) => {
            uploadedImagesCount++;
            return res.url;
          })
          .catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : "Embedded image upload failed";
            allErrors.push(`Row ${item.rowNumber} ("${item.title}"): ${msg}`);
            return null;
          }),
      );
    }

    const uploadedUrls: string[] = [];
    for (let offset = 0; offset < imageTasks.length; offset += 4) {
      const batchUrls = await Promise.all(imageTasks.slice(offset, offset + 4));
      for (const u of batchUrls) {
        if (u && !uploadedUrls.includes(u)) uploadedUrls.push(u);
      }
    }

    await prisma.product.create({
      data: {
        title: item.title,
        slug: uniqueSlug,
        description: item.description,
        categoryId,
        subcategory: item.subcategory,
        brand: item.brand,
        model: item.model,
        upc: item.upc,
        tcin: item.tcin,
        condition: item.condition,
        qty: item.qty,
        retailPrice: item.retailPrice,
        a1Price: item.a1Price,
        status: item.status,
        isFeatured: item.isFeatured,
        isNewArrival: item.isNewArrival,
        isClearance: item.isClearance,
        isDealOfDay: item.isDealOfDay,
        seoTitle: item.seoTitle,
        seoDesc: item.seoDesc,
        sourceBatchId: batch.id,
        ...(uploadedUrls.length > 0
          ? {
              images: {
                create: uploadedUrls.map((url, sortOrder) => ({
                  url,
                  alt: item.title,
                  sortOrder,
                })),
              },
            }
          : {}),
      },
    });
    imported++;
  }

  for (let offset = 0; offset < prepared.length; offset += 10) {
    await Promise.all(prepared.slice(offset, offset + 10).map(processOneProduct));
  }

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: { status: "COMPLETED", itemCount: imported },
  });

  if (imported > 0) {
    revalidateTag("products", { expire: 0 });
    revalidateTag("categories", { expire: 0 });
    revalidatePath("/admin/products");
    revalidatePath("/admin/media");
    revalidatePath("/shop");
    revalidatePath("/");
  }

  return NextResponse.json({
    imported,
    skipped,
    createdCategories,
    uploadedImages: uploadedImagesCount,
    errors: allErrors,
  });
}

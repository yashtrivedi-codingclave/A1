import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { uploadImageUrlToCloudinary, uploadToCloudinary } from "@/lib/cloudinary";
import { createProductCodeAllocator, normalizeProductCode } from "@/lib/product-code";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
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
  productCode?: string | null;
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

export type JsonProductRowInput = {
  rowNumber: number;
  productCode?: string | null;
  title: string;
  slug?: string;
  category: string;
  subcategory: string | null;
  retailPrice: number;
  a1Price: number;
  qty: number;
  brand: string | null;
  model: string | null;
  upc: string | null;
  tcin: string | null;
  condition: string | null;
  status: "ACTIVE" | "DRAFT" | "SOLD_OUT" | "ARCHIVED";
  description: string | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isClearance: boolean;
  isDealOfDay: boolean;
  seoTitle: string | null;
  seoDesc: string | null;
  imageUrls: string[];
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

async function resolveCategoryMapAndCreateMissing(categoryNames: string[]) {
  const existingCategories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true },
  });

  const categoryByKey = new Map<string, { id: string; name: string }>();
  const usedCategorySlugs = new Set<string>();
  for (const cat of existingCategories) {
    categoryByKey.set(cat.name.trim().toLowerCase(), cat);
    categoryByKey.set(cat.slug.trim().toLowerCase(), cat);
    usedCategorySlugs.add(cat.slug.toLowerCase());
  }

  let createdCategories = 0;
  for (const rawName of categoryNames) {
    const cleanName = rawName.trim() || "General";
    const key = cleanName.toLowerCase();
    if (categoryByKey.has(key)) continue;

    const baseSlug = slugifyText(cleanName);
    let slug = baseSlug;
    let suffix = 2;
    while (usedCategorySlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    usedCategorySlugs.add(slug);

    const created = await prisma.category.create({
      data: { name: cleanName, slug, isActive: true },
      select: { id: true, name: true, slug: true },
    });
    categoryByKey.set(key, created);
    categoryByKey.set(slug, created);
    createdCategories++;
  }

  return { categoryByKey, createdCategories };
}

async function handleJsonImport(
  req: Request,
  userId?: string,
) {
  const body = (await req.json().catch(() => null)) as {
    mode?: string;
    categories?: string[];
    slugs?: string[];
    productCodes?: string[];
    filename?: string;
    totalRows?: number;
    batchId?: string | null;
    finalize?: boolean;
    rows?: JsonProductRowInput[];
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (body.mode === "preview") {
    const normalizedInputCodes = (body.productCodes ?? [])
      .map((c) => normalizeProductCode(c))
      .filter((c): c is string => Boolean(c));

    const [existingCategories, existingProducts, existingCodeRows] = await Promise.all([
      prisma.category.findMany({ select: { name: true, slug: true } }),
      body.slugs?.length
        ? prisma.product.findMany({
            where: { slug: { in: body.slugs } },
            select: { slug: true },
          })
        : Promise.resolve([]),
      normalizedInputCodes.length
        ? prisma.product.findMany({
            where: { productCode: { in: normalizedInputCodes } },
            select: { productCode: true },
          })
        : Promise.resolve([]),
    ]);

    const categoryMap: Record<string, string> = {};
    for (const cat of existingCategories) {
      categoryMap[cat.name.trim().toLowerCase()] = cat.name;
      categoryMap[cat.slug.trim().toLowerCase()] = cat.name;
    }

    return NextResponse.json({
      existingCategories: categoryMap,
      existingSlugs: existingProducts.map((p) => p.slug.toLowerCase()),
      existingCodes: existingCodeRows
        .map((p) => p.productCode?.toUpperCase())
        .filter((c): c is string => Boolean(c)),
    });
  }

  const chunkRows = Array.isArray(body.rows) ? body.rows : [];
  if (chunkRows.length === 0 && !body.finalize) {
    return NextResponse.json({ error: "No product rows in import batch." }, { status: 400 });
  }
  if ((body.totalRows ?? chunkRows.length) > MAX_SPREADSHEET_ROWS) {
    return NextResponse.json(
      { error: `Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per import.` },
      { status: 400 },
    );
  }

  let batchId = body.batchId ?? null;
  if (!batchId) {
    const batch = await prisma.importBatch.create({
      data: {
        filename: (body.filename || "import.xlsx").slice(0, 255),
        rowCount: body.totalRows ?? chunkRows.length,
        itemCount: 0,
        status: "PROCESSING",
        createdById: userId ?? null,
      },
      select: { id: true },
    });
    batchId = batch.id;
  }

  const categoryNames = [...new Set(chunkRows.map((r) => r.category?.trim() || "General"))];
  const { categoryByKey, createdCategories } = await resolveCategoryMapAndCreateMissing(categoryNames);

  const existingProducts = await prisma.product.findMany({ select: { slug: true, productCode: true } });
  const usedProductSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()));
  const codeAllocator = createProductCodeAllocator(existingProducts.map((p) => p.productCode));

  const allErrors: string[] = [];
  let imported = 0;
  let skipped = 0;
  let uploadedImagesCount = 0;
  const urlUploadCache = new Map<string, Promise<string | null>>();

  function resolveUrlUpload(url: string, rowNumber: number, title: string): Promise<string | null> {
    if (isCloudinaryImageUrl(url)) {
      return Promise.resolve(url);
    }
    const existing = urlUploadCache.get(url);
    if (existing) return existing;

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

  type PreparedJson = {
    row: JsonProductRowInput;
    productCode: string;
    uniqueSlug: string;
    categoryId: string;
  };
  const prepared: PreparedJson[] = [];

  for (const row of chunkRows) {
    const preferredCode = normalizeProductCode(row.productCode);
    if (preferredCode && codeAllocator.isTaken(preferredCode)) {
      skipped++;
      allErrors.push(`Row ${row.rowNumber} ("${row.title}"): code "${preferredCode}" already exists — skipped.`);
      continue;
    }
    if (row.slug && usedProductSlugs.has(row.slug.toLowerCase())) {
      skipped++;
      allErrors.push(`Row ${row.rowNumber} ("${row.title}"): slug "${row.slug}" already exists — skipped.`);
      continue;
    }

    const baseSlug = row.slug ? slugifyText(row.slug) : slugifyText(row.title);
    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (usedProductSlugs.has(uniqueSlug.toLowerCase())) {
      uniqueSlug = `${baseSlug}-${suffix++}`;
    }
    usedProductSlugs.add(uniqueSlug.toLowerCase());

    const cat = categoryByKey.get((row.category?.trim() || "General").toLowerCase());
    if (!cat) {
      skipped++;
      allErrors.push(`Row ${row.rowNumber} ("${row.title}"): could not resolve category.`);
      continue;
    }

    const productCode = (preferredCode ? codeAllocator.claim(preferredCode) : null) ?? codeAllocator.next();
    prepared.push({ row, productCode, uniqueSlug, categoryId: cat.id });
  }

  async function processChunkRow({ row, productCode, uniqueSlug, categoryId }: PreparedJson) {
    const rawUrls = (row.imageUrls ?? []).slice(0, MAX_IMAGES_PER_PRODUCT);
    const resolvedUrls: string[] = [];

    for (let offset = 0; offset < rawUrls.length; offset += 4) {
      const results = await Promise.all(
        rawUrls.slice(offset, offset + 4).map((url) => resolveUrlUpload(url, row.rowNumber, row.title)),
      );
      for (const u of results) {
        if (u && !resolvedUrls.includes(u)) resolvedUrls.push(u);
      }
    }

    await prisma.product.create({
      data: {
        productCode,
        title: row.title.slice(0, 300),
        slug: uniqueSlug,
        description: row.description,
        categoryId,
        subcategory: row.subcategory,
        brand: row.brand,
        model: row.model,
        upc: row.upc,
        tcin: row.tcin,
        condition: row.condition,
        qty: Math.max(0, Number(row.qty) || 0),
        retailPrice: Number(row.retailPrice) || 0,
        a1Price: Number(row.a1Price) || 0,
        status: row.status,
        isFeatured: Boolean(row.isFeatured),
        isNewArrival: Boolean(row.isNewArrival),
        isClearance: Boolean(row.isClearance),
        isDealOfDay: Boolean(row.isDealOfDay),
        seoTitle: row.seoTitle,
        seoDesc: row.seoDesc,
        sourceBatchId: batchId,
        ...(resolvedUrls.length > 0
          ? {
              images: {
                create: resolvedUrls.map((url, sortOrder) => ({
                  url,
                  alt: row.title.slice(0, 300),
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
    await Promise.all(prepared.slice(offset, offset + 10).map(processChunkRow));
  }

  if (body.finalize && batchId) {
    const totalImportedInBatch = await prisma.product.count({
      where: { sourceBatchId: batchId },
    });
    await prisma.importBatch.update({
      where: { id: batchId },
      data: { status: "COMPLETED", itemCount: totalImportedInBatch },
    });

    if (totalImportedInBatch > 0) {
      revalidateTag("products", { expire: 0 });
      revalidateTag("categories", { expire: 0 });
      revalidatePath("/admin/products");
      revalidatePath("/admin/media");
      revalidatePath("/shop");
      revalidatePath("/");
    }
  }

  return NextResponse.json({
    batchId,
    imported,
    skipped,
    createdCategories,
    uploadedImages: uploadedImagesCount,
    errors: allErrors,
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return handleJsonImport(req, session.user.id);
  }
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Expected multipart form data or JSON" }, { status: 400 });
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
    prisma.product.findMany({ select: { slug: true, productCode: true } }),
  ]);

  const existingCategoryMap = new Map<string, { id: string; name: string }>();
  for (const cat of existingCategories) {
    existingCategoryMap.set(cat.name.trim().toLowerCase(), cat);
    existingCategoryMap.set(cat.slug.trim().toLowerCase(), cat);
  }

  const usedProductSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()));
  const codeAllocator = createProductCodeAllocator(existingProducts.map((p) => p.productCode));
  const newCategoryNames: string[] = [];
  const plannedNewCatKeys = new Set<string>();

  const previewRows: ProductImportPreviewRow[] = parsedProducts.map((item) => {
    const catKey = item.category.trim().toLowerCase();
    const matchedCat = existingCategoryMap.get(catKey);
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
    const explicitCodeTaken = Boolean(item.productCode && codeAllocator.isTaken(item.productCode));
    const warning = explicitCodeTaken
      ? `Product code "${item.productCode}" already exists — skipped.`
      : explicitSlugTaken
        ? `Slug "${item.slug}" already exists — skipped.`
        : missingFilenames.length > 0
          ? `Missing local photo(s): ${missingFilenames.join(", ")}`
          : undefined;

    return {
      rowNumber: item.rowNumber,
      productCode: item.productCode ?? "Auto",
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
      willSkip: explicitSlugTaken || explicitCodeTaken,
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

  const { categoryByKey, createdCategories } = await resolveCategoryMapAndCreateMissing(newCategoryNames);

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
    productCode: string;
    uniqueSlug: string;
    categoryId: string;
  };
  const prepared: PreparedProduct[] = [];

  for (const item of parsedProducts) {
    if (item.productCode && codeAllocator.isTaken(item.productCode)) {
      skipped++;
      allErrors.push(`Row ${item.rowNumber} ("${item.title}"): code "${item.productCode}" already exists — skipped.`);
      continue;
    }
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

    const productCode = (item.productCode ? codeAllocator.claim(item.productCode) : null) ?? codeAllocator.next();
    prepared.push({ item, productCode, uniqueSlug, categoryId: cat.id });
  }

  async function processOneProduct({ item, productCode, uniqueSlug, categoryId }: PreparedProduct) {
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
        productCode,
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
    batchId: batch.id,
    imported,
    skipped,
    createdCategories,
    uploadedImages: uploadedImagesCount,
    errors: allErrors,
  });
}

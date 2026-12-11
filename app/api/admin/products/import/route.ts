import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  buildSampleCsvText,
  buildSampleWorkbookBuffer,
  MAX_SPREADSHEET_BYTES,
  parseSpreadsheetBuffer,
} from "@/lib/spreadsheet";
import {
  parseProductSpreadsheetRows,
  PRODUCT_SAMPLE_HEADERS,
  PRODUCT_SAMPLE_ROWS,
  slugifyText,
} from "@/lib/product-import";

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
  willSkip?: boolean;
  warning?: string;
};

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
      return NextResponse.json({ error: "File must be under 5 MB." }, { status: 400 });
    }
    arrayBuffer = await file.arrayBuffer();
  } catch {
    return NextResponse.json({ error: "Failed to read uploaded file." }, { status: 400 });
  }

  const { rows: rawRows, errors: sheetErrors } = await parseSpreadsheetBuffer(arrayBuffer, filename);
  if (sheetErrors.length && rawRows.length === 0) {
    return NextResponse.json({ error: sheetErrors[0] }, { status: 400 });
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

    const explicitSlugTaken = Boolean(item.slug && usedProductSlugs.has(item.slug.toLowerCase()));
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
      willSkip: explicitSlugTaken,
      warning: explicitSlugTaken
        ? `Slug "${item.slug}" already exists — skipped.`
        : item.imageWarning,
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

  let imported = 0;
  let skipped = 0;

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

    await prisma.product.create({
      data: {
        title: item.title,
        slug: uniqueSlug,
        description: item.description,
        categoryId: cat.id,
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
        sourceBatchId: batch.id,
        ...(item.imageUrl
          ? {
              images: {
                create: [{ url: item.imageUrl, alt: item.title, sortOrder: 0 }],
              },
            }
          : {}),
      },
    });
    imported++;
  }

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: { status: "COMPLETED", itemCount: imported },
  });

  if (imported > 0) {
    revalidateTag("products", { expire: 0 });
    revalidateTag("categories", { expire: 0 });
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath("/");
  }

  return NextResponse.json({
    imported,
    skipped,
    createdCategories,
    errors: allErrors,
  });
}


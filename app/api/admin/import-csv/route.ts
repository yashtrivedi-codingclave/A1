import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parsePalletCsv, palletTotals, type RawRow } from "@/lib/csv-parser";
import {
  buildSampleCsvText,
  buildSampleWorkbookBuffer,
  MAX_SPREADSHEET_BYTES,
  MAX_SPREADSHEET_ROWS,
  parseSpreadsheetBuffer,
  rowsToCsvText,
} from "@/lib/spreadsheet";
import { PALLET_SAMPLE_HEADERS, PALLET_SAMPLE_ROWS } from "@/lib/product-import";

export const maxDuration = 60;

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = new URL(req.url).searchParams.get("sample")?.toLowerCase() === "csv" ? "csv" : "xlsx";

  if (format === "csv") {
    const csv = buildSampleCsvText(PALLET_SAMPLE_HEADERS, PALLET_SAMPLE_ROWS);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="pallets-import-sample.csv"',
      },
    });
  }

  const buffer = await buildSampleWorkbookBuffer(
    "Pallets Sample",
    PALLET_SAMPLE_HEADERS,
    PALLET_SAMPLE_ROWS,
  );
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="pallets-import-sample.xlsx"',
    },
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await req.json().catch(() => null)) as {
      groups?: Array<{ palletId: string; rows: RawRow[] }>;
      finalize?: boolean;
    } | null;
    if (!body || !Array.isArray(body.groups)) {
      return NextResponse.json({ error: "Expected pallet groups payload." }, { status: 400 });
    }

    let imported = 0;
    const skipped: string[] = [];

    for (const group of body.groups) {
      const existing = await prisma.pallet.findUnique({ where: { palletId: group.palletId } }).catch(() => null);
      if (existing) {
        skipped.push(group.palletId);
        continue;
      }

      const totals = palletTotals(group.rows);
      const lotId = group.rows[0]?.lotId ?? "";
      const theme = group.rows[0]?.sellerCategory ?? "General";

      const pallet = await prisma.pallet.create({
        data: {
          palletId: group.palletId,
          lotId,
          title: `${theme} Pallet — ${group.palletId}`,
          theme,
          status: "AVAILABLE",
          unitCount: totals.unitCount,
          totalRetail: totals.totalRetail,
          a1Price: totals.totalA1,
        },
      });

      await prisma.palletItem.createMany({
        data: group.rows.map((r) => ({
          palletId: pallet.id,
          itemNumber: r.itemNumber,
          description: r.description,
          qty: r.qty,
          retailPrice: r.retailPrice,
          a1Price: r.a1Price,
          brand: r.brand || null,
          upc: r.upc || null,
          tcin: r.tcin || null,
          origin: r.origin || null,
          category: r.category || null,
          condition: r.condition || null,
          productClass: r.productClass || null,
          department: r.department || null,
          subcategory: r.subcategory || null,
          model: r.model || null,
        })),
      });

      imported++;
    }

    if (body.finalize) {
      revalidateTag("pallets", { expire: 0 });
      revalidatePath("/admin/pallets");
      revalidatePath("/pallets");
      revalidatePath("/");
    }

    return NextResponse.json({ imported, errors: skipped });
  }

  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Expected multipart form data or JSON" }, { status: 400 });
  }

  let filename = "import.csv";
  let mode: "preview" | "import" = "import";
  let arrayBuffer: ArrayBuffer;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (formData.get("mode") === "preview") mode = "preview";
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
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
  } catch {
    return NextResponse.json({ error: "Failed to read file" }, { status: 400 });
  }

  let csvText: string;
  if (filename.toLowerCase().endsWith(".xlsx")) {
    const { rows, errors: xlsxErrors } = await parseSpreadsheetBuffer(arrayBuffer, filename);
    if (xlsxErrors.length && rows.length === 0) {
      return NextResponse.json({ error: xlsxErrors[0] }, { status: 400 });
    }
    csvText = rowsToCsvText(rows);
  } else {
    csvText = new TextDecoder("utf-8").decode(arrayBuffer);
  }

  const { rows: parsedRows, palletGroups, errors: parseErrors } = parsePalletCsv(csvText);
  if (parsedRows.length > MAX_SPREADSHEET_ROWS) {
    return NextResponse.json(
      { error: `Too many rows (${parsedRows.length}). Maximum ${MAX_SPREADSHEET_ROWS.toLocaleString()} rows are allowed per upload.` },
      { status: 400 },
    );
  }

  if (mode === "preview") {
    const groups = Array.from(palletGroups.entries()).map(([id, rows]) => {
      const totals = palletTotals(rows);
      return {
        palletId: id,
        unitCount: totals.unitCount,
        totalRetail: totals.totalRetail,
        totalA1: totals.totalA1,
        savingsPct: totals.savingsPct,
      };
    });
    return NextResponse.json({
      rowCount: parsedRows.length,
      groups,
      errors: parseErrors,
    });
  }

  let imported = 0;
  const skipped: string[] = [];

  for (const [palletId, rows] of palletGroups) {
    const existing = await prisma.pallet.findUnique({ where: { palletId } }).catch(() => null);
    if (existing) {
      skipped.push(palletId);
      continue;
    }

    const totals = palletTotals(rows);
    const lotId = rows[0]?.lotId ?? "";
    const theme = rows[0]?.sellerCategory ?? "General";

    const pallet = await prisma.pallet.create({
      data: {
        palletId,
        lotId,
        title: `${theme} Pallet — ${palletId}`,
        theme,
        status: "AVAILABLE",
        unitCount: totals.unitCount,
        totalRetail: totals.totalRetail,
        a1Price: totals.totalA1,
      },
    });

    await prisma.palletItem.createMany({
      data: rows.map((r) => ({
        palletId: pallet.id,
        itemNumber: r.itemNumber,
        description: r.description,
        qty: r.qty,
        retailPrice: r.retailPrice,
        a1Price: r.a1Price,
        brand: r.brand || null,
        upc: r.upc || null,
        tcin: r.tcin || null,
        origin: r.origin || null,
        category: r.category || null,
        condition: r.condition || null,
        productClass: r.productClass || null,
        department: r.department || null,
        subcategory: r.subcategory || null,
        model: r.model || null,
      })),
    });

    imported++;
  }

  if (imported > 0) {
    revalidateTag("pallets", { expire: 0 });
    revalidatePath("/admin/pallets");
    revalidatePath("/pallets");
    revalidatePath("/");
  }

  return NextResponse.json({ imported, errors: skipped });
}

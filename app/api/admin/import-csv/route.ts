import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parsePalletCsv, palletTotals } from "@/lib/csv-parser";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  let text: string;
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }
    text = await file.text();
  } catch {
    return NextResponse.json({ error: "Failed to read file" }, { status: 400 });
  }

  const { palletGroups, errors } = parsePalletCsv(text);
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

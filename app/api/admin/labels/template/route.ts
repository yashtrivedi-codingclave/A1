import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { buildSampleCsvText, buildSampleWorkbookBuffer } from "@/lib/spreadsheet";
import { LABEL_TEMPLATE_HEADERS, LABEL_TEMPLATE_SAMPLE } from "@/lib/labels/parse";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const headers = [...LABEL_TEMPLATE_HEADERS];
  if (new URL(req.url).searchParams.get("format") === "csv") {
    return new NextResponse(`\uFEFF${buildSampleCsvText(headers, LABEL_TEMPLATE_SAMPLE)}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="label-template.csv"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const buffer = await buildSampleWorkbookBuffer("Labels", headers, LABEL_TEMPLATE_SAMPLE);
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="label-template.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}

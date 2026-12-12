import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { MAX_SPREADSHEET_BYTES, parseSpreadsheetBuffer } from "@/lib/spreadsheet";
import { rowsFromSpreadsheet } from "@/lib/labels/parse";

/** Reads an uploaded .xlsx / .csv and returns label rows. Nothing is saved to the database. */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an Excel (.xlsx) or CSV file." }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: "The file is empty." }, { status: 400 });
  if (file.size > MAX_SPREADSHEET_BYTES) return NextResponse.json({ error: "The file is too large." }, { status: 413 });

  let parsed;
  try {
    parsed = await parseSpreadsheetBuffer(await file.arrayBuffer(), file.name);
  } catch {
    return NextResponse.json({ error: "Could not read this file. Save it again as .xlsx or .csv and retry." }, { status: 422 });
  }
  if (parsed.errors.length && parsed.rows.length === 0) {
    return NextResponse.json({ error: parsed.errors[0], errors: parsed.errors }, { status: 422 });
  }

  const labels = rowsFromSpreadsheet(parsed.rows);
  const errors = [...parsed.errors, ...labels.errors];
  if (labels.rows.length === 0) {
    return NextResponse.json({ error: errors[0] ?? "No label rows found.", errors }, { status: 422 });
  }
  return NextResponse.json({ rows: labels.rows, errors, warnings: labels.warnings, matched: labels.matched });
}

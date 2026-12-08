import type { Metadata } from "next";
import { CsvImportClient } from "./csv-import-client";

export const instant = false;

export const metadata: Metadata = {
  title: "CSV Import",
};

export default function AdminImportPage() {
  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-display font-black text-2xl">CSV Import</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Upload a supplier pallet manifest CSV to import products and pallet data.
        </p>
      </div>
      <CsvImportClient />
    </div>
  );
}

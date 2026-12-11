import type { Metadata } from "next";
import { ImportCenterClient } from "./import-center-client";

export const instant = false;

export const metadata: Metadata = {
  title: "Excel & CSV Import",
};

export default function AdminImportPage() {
  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-display font-black text-2xl">Excel &amp; CSV Import</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Download a sample template, upload your Excel (.xlsx) or CSV (.csv) sheet, preview rows, and bulk-list products or pallets.
        </p>
      </div>
      <ImportCenterClient />
    </div>
  );
}

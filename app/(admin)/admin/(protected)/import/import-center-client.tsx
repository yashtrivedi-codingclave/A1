"use client";

import { useState } from "react";
import { Package, Archive } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductImportClient } from "../products/product-import-client";
import { CsvImportClient } from "./csv-import-client";

export function ImportCenterClient() {
  const [tab, setTab] = useState<"products" | "pallets">("products");

  return (
    <div className="flex flex-col gap-5">
      <div className="inline-flex w-fit rounded-lg border border-[var(--border)] bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("products")}
          className={cn(
            "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-colors",
            tab === "products"
              ? "bg-[var(--navy-900)] text-white"
              : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
          )}
        >
          <Package size={15} aria-hidden /> Import Products
        </button>
        <button
          type="button"
          onClick={() => setTab("pallets")}
          className={cn(
            "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-colors",
            tab === "pallets"
              ? "bg-[var(--navy-900)] text-white"
              : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
          )}
        >
          <Archive size={15} aria-hidden /> Import Pallets
        </button>
      </div>

      {tab === "products" ? <ProductImportClient /> : <CsvImportClient />}
    </div>
  );
}


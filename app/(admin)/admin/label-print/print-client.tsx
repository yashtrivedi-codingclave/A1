"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import { LabelSheets } from "@/components/labels/label-sheet";
import { LABEL_JOB_STORAGE_KEY, parseLabelJob } from "@/lib/labels/job";
import { countLabels, labelsPerSheet, paginate, expandLabels } from "@/lib/labels/layout";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
const getRaw = () => window.localStorage.getItem(LABEL_JOB_STORAGE_KEY);
const getServerRaw = () => null;

export function PrintClient() {
  const raw = useSyncExternalStore(subscribe, getRaw, getServerRaw);
  const job = parseLabelJob(raw);

  if (!job) {
    return (
      <main className="mx-auto max-w-md p-10 text-center">
        <h1 className="font-display text-xl font-black">No labels to print</h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Build a label job first, then press Print.</p>
        <Link href="/admin/labels" className="mt-4 inline-block rounded-[var(--radius)] bg-[var(--navy-900)] px-4 py-2 text-sm font-medium text-white">
          Back to Print Labels
        </Link>
      </main>
    );
  }

  const total = countLabels(job.rows);
  const sheets = paginate(expandLabels(job.rows), job.config, job.startPosition).length;
  const { config } = job;

  return (
    <div className="label-print-root bg-neutral-200 print:bg-white">
      <style>{`
        @page { size: ${config.pageWidth}in ${config.pageHeight}in; margin: 0; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          .label-print-toolbar { display: none !important; }
          .label-print-pages { padding: 0 !important; gap: 0 !important; }
          .label-print-pages .label-sheet { box-shadow: none !important; }
        }
      `}</style>

      <div className="label-print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-white px-4 py-3">
        <div className="text-sm">
          <strong>{total}</strong> label{total === 1 ? "" : "s"} · <strong>{sheets}</strong> sheet{sheets === 1 ? "" : "s"} · {config.pageWidth}″ × {config.pageHeight}″ paper ·{" "}
          {labelsPerSheet(config)} per sheet
          <p className="text-xs text-[var(--muted-foreground)]">In the print dialog choose Paper: Letter, Margins: None, Scale: 100% (turn off “Fit to page”).</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/labels" className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--muted)]">
            Back
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-[var(--radius)] bg-[var(--navy-900)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--navy-800)]"
          >
            <Printer size={14} aria-hidden /> Print / Save as PDF
          </button>
        </div>
      </div>

      <div className="label-print-pages flex flex-col items-center gap-6 overflow-x-auto p-6">
        <LabelSheets rows={job.rows} config={job.config} style={job.style} startPosition={job.startPosition} />
      </div>
    </div>
  );
}

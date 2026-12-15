"use client";
// Report export actions: CSV download (route handler) + print / save-as-PDF
// via the browser print dialog on this print-friendly page.
import { Download, Printer } from "lucide-react";
import { btnPrimary, btnSecondary } from "@/components/workspace/ui";

export default function ReportsActions({ csvHref }: { csvHref: string }) {
  return (
    <div className="flex gap-2 print:hidden">
      <a href={csvHref} className={btnPrimary}>
        <Download className="h-4 w-4" /> Export CSV
      </a>
      <button type="button" className={btnSecondary} onClick={() => window.print()}>
        <Printer className="h-4 w-4" /> Print / PDF
      </button>
    </div>
  );
}

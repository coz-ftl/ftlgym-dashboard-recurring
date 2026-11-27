"use client";

import { useEffect, useState } from "react";
import type { TransactionExport } from "../export";

/** Saves text as a file in the browser (Excel needs the BOM to read UTF-8 names correctly). */
function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

type ExportButtonProps = {
  /** Builds the file for the current filters. Called only when the button is clicked. */
  build: () => TransactionExport;
  disabled: boolean;
};

export function ExportButton({ build, disabled }: ExportButtonProps) {
  const [message, setMessage] = useState("");

  // Hide the confirmation after a few seconds.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  function handleClick() {
    const { filename, csv, rowCount } = build();
    downloadCsv(filename, csv);
    setMessage(`Exported ${rowCount} transaction${rowCount === 1 ? "" : "s"}`);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        title="Download the transactions that match the filters as a CSV file"
        className="flex h-10 items-center gap-2 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
        </svg>
        Export
      </button>
      <span role="status" className="text-xs font-semibold text-success">
        {message}
      </span>
    </>
  );
}

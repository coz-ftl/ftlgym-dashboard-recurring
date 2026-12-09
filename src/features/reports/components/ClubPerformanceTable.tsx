"use client";

import { useMemo, useState } from "react";
import type { ClubPerformanceRow } from "../types";

type Props = {
  rows: ClubPerformanceRow[];
};

type SortKey = keyof ClubPerformanceRow;
type SortDir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "club", label: "Club", align: "left" },
  { key: "active", label: "Active", align: "right" },
  { key: "mrr", label: "MRR", align: "right" },
  { key: "success", label: "Success", align: "right" },
  { key: "recovery", label: "Recovery", align: "right" },
  { key: "cancellation", label: "Cancellation", align: "right" },
];

/** Pull a sortable number from formatted report cells (counts, Rp, %). */
function numericSortValue(raw: string): number | null {
  const cleaned = raw.replace(/[^\d,.-]/g, "").trim();
  if (!cleaned) return null;
  // id-ID style: thousand "." and decimal ","
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned.replace(/,/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function compareRows(a: ClubPerformanceRow, b: ClubPerformanceRow, key: SortKey, dir: SortDir): number {
  const left = a[key] ?? "";
  const right = b[key] ?? "";
  const factor = dir === "asc" ? 1 : -1;

  if (key === "club") {
    return factor * left.localeCompare(right, undefined, { sensitivity: "base" });
  }

  const leftNum = numericSortValue(left);
  const rightNum = numericSortValue(right);
  if (leftNum != null && rightNum != null) {
    return factor * (leftNum - rightNum);
  }
  return factor * left.localeCompare(right, undefined, { sensitivity: "base", numeric: true });
}

/** Club breakdown table shown under the selected report chart. */
export function ClubPerformanceTable({ rows }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("club");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sorted = useMemo(
    () => [...rows].sort((a, b) => compareRows(a, b, sortKey, sortDir)),
    [rows, sortKey, sortDir],
  );

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir(key === "club" ? "asc" : "desc");
  }

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
        <h2 className="m-0 text-base font-bold">Club performance</h2>
        <span className="text-xs text-slate">Current snapshot by club · not changed by the date range</span>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))] gap-3 bg-field-bg px-5 py-2.5 text-xs font-semibold text-slate">
            {COLUMNS.map((col) => {
              const active = sortKey === col.key;
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => toggleSort(col.key)}
                  aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
                  className={`inline-flex items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold text-slate hover:text-heading ${
                    col.align === "right" ? "justify-end" : "justify-start"
                  }`}
                >
                  <span>{col.label}</span>
                  <span aria-hidden="true" className={active ? "text-heading" : "text-slate/50"}>
                    {active ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
                  </span>
                </button>
              );
            })}
          </div>
          {sorted.map((row) => (
            <div
              key={row.club}
              className="grid grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))] gap-3 border-t border-line-soft px-5 py-[11px] text-[13px] tabular-nums"
            >
              <span className="font-semibold">{row.club}</span>
              <span className="text-right">{row.active}</span>
              <span className="text-right">{row.mrr}</span>
              <span className="text-right">{row.success}</span>
              <span className="text-right">{row.recovery}</span>
              <span className="text-right">{row.cancellation}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

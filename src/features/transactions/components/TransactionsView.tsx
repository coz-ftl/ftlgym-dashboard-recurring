"use client";

import { useMemo, useRef, useState } from "react";
import { Pagination } from "@/components/ui/Pagination";
import { buildTransactionsExport } from "../export";
import {
  clubOptions,
  defaultFilters,
  filterTransactions,
  methodOptions,
  rangePhrase,
  statusOptions,
  summarize,
} from "../filters";
import type { Transaction, TransactionFilters } from "../types";
import { TransactionDetail } from "./TransactionDetail";
import { TransactionFilterBar } from "./TransactionFilterBar";
import { TransactionsTable } from "./TransactionsTable";
import { TransactionSummaryBar } from "./TransactionSummaryBar";

const PAGE_SIZE = 10;

type Props = {
  /** All transactions, newest first (loaded on the server by TransactionsData). */
  rows: Transaction[];
  /** Today's date (YYYY-MM-DD): the end of the date range. */
  today: string;
};

/**
 * Data flow on this page:
 *   API (server)  ->  rows  ->  filterTransactions() with the filters below  ->  summary + one page of the table
 * Clicking a transaction ID shows its details underneath the table.
 */
export function TransactionsView({ rows, today }: Props) {
  const [filters, setFilters] = useState<TransactionFilters>(defaultFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const clubs = useMemo(() => clubOptions(rows), [rows]);
  const statuses = useMemo(() => statusOptions(rows), [rows]);
  const methods = useMemo(() => methodOptions(rows), [rows]);
  const filtered = useMemo(() => filterTransactions(rows, filters, today), [rows, filters, today]);
  const summary = useMemo(() => summarize(filtered), [filtered]);

  // Stay on a valid page even if the list got shorter.
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Show the clicked transaction; until one is clicked (or if it is filtered out), the first row of the page.
  const selected = filtered.find((t) => t.id === selectedId) ?? pageRows[0] ?? null;

  function changeFilters(next: TransactionFilters) {
    setFilters(next);
    setPage(1); // a new filter always starts from the first page
  }

  function select(id: string) {
    setSelectedId(id);
    // The details sit below the table, so bring them into view (without animation if the user prefers that).
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    detailRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  }

  return (
    <div className="flex flex-col gap-4">
      <TransactionFilterBar
        filters={filters}
        clubOptions={clubs}
        statusOptions={statuses}
        methodOptions={methods}
        shown={filtered.length}
        total={rows.length}
        buildExport={() => buildTransactionsExport(filtered, filters, today)}
        onChange={changeFilters}
        onReset={() => changeFilters(defaultFilters)}
      />

      <TransactionSummaryBar summary={summary} phrase={rangePhrase[filters.range]} />

      <section aria-label="Transaction list" className="overflow-hidden rounded-xl border border-line bg-white">
        <TransactionsTable rows={pageRows} selectedId={selected?.id ?? null} onSelect={select} />
        <Pagination page={currentPage} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
      </section>

      <div ref={detailRef}>{selected && <TransactionDetail transaction={selected} />}</div>
    </div>
  );
}

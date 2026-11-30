"use client";

import { useMemo, useState } from "react";
import { Pagination } from "@/components/ui/Pagination";
import { defaultFilters, filterRows, optionsFrom, statusList } from "../filters";
import type { SubscriptionFilters, SubscriptionRow } from "../types";
import { SubscriptionFilterBar } from "./SubscriptionFilterBar";
import { SubscriptionsTable } from "./SubscriptionsTable";

const PAGE_SIZE = 10;

type Props = {
  /** All subscriptions from the API (loaded on the server by SubscriptionsData). */
  rows: SubscriptionRow[];
  /** Today's date (YYYY-MM-DD), used by the "next billing" filter. */
  today: string;
};

/**
 * Data flow on this page:
 *   API (server)  ->  rows  ->  filterRows() with the filters below  ->  one page of the table
 * Filtering and paging happen in the browser, because the API returns every record at once.
 */
export function SubscriptionsView({ rows, today }: Props) {
  const [filters, setFilters] = useState<SubscriptionFilters>(defaultFilters);
  const [page, setPage] = useState(1);

  const statuses = useMemo(() => statusList(rows), [rows]);
  const clubOptions = useMemo(() => optionsFrom(rows, (r) => r.clubName, "Club: All"), [rows]);
  const packageOptions = useMemo(() => optionsFrom(rows, (r) => r.packageTitle, "Package: All"), [rows]);

  const filtered = useMemo(() => filterRows(rows, filters, today), [rows, filters, today]);

  // Stay on a valid page even if the list got shorter.
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeFilters(next: SubscriptionFilters) {
    setFilters(next);
    setPage(1); // a new filter always starts from the first page
  }

  return (
    <div className="flex flex-col gap-4">
      <SubscriptionFilterBar
        rows={rows}
        today={today}
        filters={filters}
        statuses={statuses}
        clubOptions={clubOptions}
        packageOptions={packageOptions}
        resultCount={filtered.length}
        onChange={changeFilters}
        onReset={() => changeFilters(defaultFilters)}
      />

      <section aria-label="Subscription list" className="overflow-hidden rounded-xl border border-line bg-white">
        <SubscriptionsTable rows={pageRows} />
        <Pagination page={currentPage} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
      </section>
    </div>
  );
}

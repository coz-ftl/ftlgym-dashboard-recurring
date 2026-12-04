import type { FilterOption } from "@/components/ui/FilterSelect";
import { rangeLabel } from "@/components/ui/MonthRangePicker";
import { monthEnd, monthStart } from "@/features/dashboard/filters";
import type { DateRange } from "@/features/dashboard/types";
import type { Transaction, TransactionFilters, TransactionSummary } from "./types";

/** Start of the page: the month of `today` with every club and status. Same start as the dashboard. */
export function transactionDefaults(today: string): TransactionFilters {
  const month = today.slice(0, 7);
  return {
    search: "",
    range: { from: monthStart(month), to: monthEnd(month) },
    club: "all",
    status: "all",
  };
}

/** How the summary bar words the range, e.g. "in Nov 2026" or "in Oct 2026 – Dec 2026". */
export function rangePhrase(range: DateRange): string {
  return `in ${rangeLabel({ from: range.from.slice(0, 7), to: range.to.slice(0, 7) })}`;
}

/** "<allLabel>" plus every different value found in the data, A–Z. Empty values become "Not recorded". */
function optionsFrom(values: string[], allLabel: string): FilterOption<string>[] {
  const unique = [...new Set(values)].sort((a, b) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });
  return [
    { value: "all", label: allLabel },
    ...unique.map((v) => ({ value: v, label: v || "Not recorded" })),
  ];
}

export function clubOptions(rows: Transaction[]): FilterOption<string>[] {
  return optionsFrom(
    rows.map((t) => t.club).filter(Boolean),
    "Club: All",
  );
}

/** Status labels found in the data (the most common first). */
export function statusOptions(rows: Transaction[]): FilterOption<string>[] {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  const statuses = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([status]) => status);
  return [{ value: "all", label: "Status: All" }, ...statuses.map((s) => ({ value: s, label: s }))];
}

// ----- The filter functions -----

/** Applies every filter. The date range is the same as the dashboard's (first and last day, inclusive). */
export function filterTransactions(rows: Transaction[], filters: TransactionFilters): Transaction[] {
  const query = filters.search.trim().toLowerCase();

  return rows.filter((t) => {
    const date = t.paidAt.slice(0, 10);
    return (
      (!query ||
        [t.id, t.subscriptionId, t.memberName, t.gatewayRef, t.packageTitle, t.gymmasterId].some((v) =>
          v.toLowerCase().includes(query),
        )) &&
      date >= filters.range.from &&
      date <= filters.range.to &&
      (filters.club === "all" || t.club === filters.club) &&
      (filters.status === "all" || t.status === filters.status)
    );
  });
}

export function isDefaultFilters(filters: TransactionFilters, today: string): boolean {
  const defaults = transactionDefaults(today);
  return (
    filters.search === defaults.search &&
    filters.range.from === defaults.range.from &&
    filters.range.to === defaults.range.to &&
    filters.club === defaults.club &&
    filters.status === defaults.status
  );
}

// ----- The summary bar -----

/** Totals for the transactions that match the filters. */
export function summarize(rows: Transaction[]): TransactionSummary {
  const byStatus = new Map<string, number>();
  let collected = 0;
  let reconcilable = 0;
  let pendingSettlement = 0;
  let unmatched = 0;

  for (const t of rows) {
    byStatus.set(t.status, (byStatus.get(t.status) ?? 0) + 1);
    if (t.status.trim().toLowerCase() === "paid") collected += t.amount;
    if (t.reconciliation) {
      reconcilable += 1;
      const r = t.reconciliation.toLowerCase();
      if (r === "pending") pendingSettlement += 1;
      if (r === "unmatched") unmatched += 1;
    }
  }

  const counts = [...byStatus.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { collected, counts, reconcilable, pendingSettlement, unmatched };
}

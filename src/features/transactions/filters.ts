import type { FilterOption } from "@/components/ui/FilterSelect";
import { addDays } from "@/features/dashboard/filters";
import type { RangeFilter, Transaction, TransactionFilters, TransactionSummary } from "./types";

export const defaultFilters: TransactionFilters = {
  search: "",
  range: "30d",
  club: "all",
  status: "all",
  method: "all",
};

export const rangeOptions: FilterOption<RangeFilter>[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All dates" },
];

/** How the summary bar words each range, e.g. "collected in the last 7 days". */
export const rangePhrase: Record<RangeFilter, string> = {
  "7d": "in the last 7 days",
  "30d": "in the last 30 days",
  "90d": "in the last 90 days",
  all: "in total",
};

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

export function methodOptions(rows: Transaction[]): FilterOption<string>[] {
  return optionsFrom(
    rows.map((t) => t.method),
    "Method: All",
  );
}

// ----- The filter functions -----

const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 } as const;

/** First day of the range (YYYY-MM-DD), or null for "All dates". Today counts as day 1. */
export function rangeStart(range: RangeFilter, today: string): string | null {
  return range === "all" ? null : addDays(today, -(RANGE_DAYS[range] - 1));
}

/** Applies every filter. `today` (YYYY-MM-DD) is the end of the date range. */
export function filterTransactions(rows: Transaction[], filters: TransactionFilters, today: string): Transaction[] {
  const query = filters.search.trim().toLowerCase();
  const from = rangeStart(filters.range, today);

  return rows.filter((t) => {
    const date = t.paidAt.slice(0, 10);
    return (
      (!query ||
        [t.id, t.subscriptionId, t.memberName, t.gatewayRef, t.packageTitle, t.gymmasterId].some((v) =>
          v.toLowerCase().includes(query),
        )) &&
      (from === null || (date >= from && date <= today)) &&
      (filters.club === "all" || t.club === filters.club) &&
      (filters.status === "all" || t.status === filters.status) &&
      (filters.method === "all" || t.method === filters.method)
    );
  });
}

export function isDefaultFilters(filters: TransactionFilters): boolean {
  return (Object.keys(defaultFilters) as (keyof TransactionFilters)[]).every(
    (key) => filters[key] === defaultFilters[key],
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

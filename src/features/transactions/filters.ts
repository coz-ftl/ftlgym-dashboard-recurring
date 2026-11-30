import type { FilterOption } from "@/components/ui/FilterSelect";
import { addDays } from "@/features/dashboard/filters";
import type {
  CardBrand,
  PaymentStatus,
  RangeFilter,
  Transaction,
  TransactionFilters,
  TransactionSummary,
} from "./types";

export const defaultFilters: TransactionFilters = {
  search: "",
  range: "30d",
  club: "all",
  status: "all",
  method: "all",
};

// ----- Options shown in the controls -----

export const PAYMENT_STATUSES: PaymentStatus[] = ["Paid", "Failed", "Processing", "Refunded", "Disputed"];
const CARD_BRANDS: CardBrand[] = ["Visa", "Mastercard", "JCB"];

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

export const statusOptions: FilterOption<TransactionFilters["status"]>[] = [
  { value: "all", label: "Status: All" },
  ...PAYMENT_STATUSES.map((s) => ({ value: s, label: s })),
];

export const methodOptions: FilterOption<TransactionFilters["method"]>[] = [
  { value: "all", label: "Method: All" },
  ...CARD_BRANDS.map((b) => ({ value: b, label: b })),
];

/** "Club: All" plus every club found in the data, A–Z. */
export function clubOptions(rows: Transaction[]): FilterOption<string>[] {
  const clubs = [...new Set(rows.map((t) => t.club).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return [{ value: "all", label: "Club: All" }, ...clubs.map((c) => ({ value: c, label: c }))];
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
      (!query || [t.id, t.subscriptionId, t.memberName, t.gatewayRef].some((v) => v.toLowerCase().includes(query))) &&
      (from === null || (date >= from && date <= today)) &&
      (filters.club === "all" || t.club === filters.club) &&
      (filters.status === "all" || t.status === filters.status) &&
      (filters.method === "all" || t.cardBrand === filters.method)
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
  const counts: Record<PaymentStatus, number> = { Paid: 0, Failed: 0, Processing: 0, Refunded: 0, Disputed: 0 };
  let collected = 0;
  let reconcilable = 0;
  let pendingSettlement = 0;
  let unmatched = 0;

  for (const t of rows) {
    counts[t.status] += 1;
    if (t.status === "Paid") collected += t.amount;
    if (t.reconciliation !== "Not applicable") reconcilable += 1;
    if (t.reconciliation === "Pending") pendingSettlement += 1;
    if (t.reconciliation === "Unmatched") unmatched += 1;
  }
  return { collected, counts, reconcilable, pendingSettlement, unmatched };
}

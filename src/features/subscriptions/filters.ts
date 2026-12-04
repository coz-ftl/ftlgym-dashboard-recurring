import type { FilterOption } from "@/components/ui/FilterSelect";
import { addDays } from "@/features/dashboard/filters";
import type { BillingFilter, RetryFilter, SubscriptionFilters, SubscriptionRow } from "./types";

export const defaultFilters: SubscriptionFilters = {
  search: "",
  status: "all",
  club: "all",
  packageTitle: "all",
  retries: "all",
  billing: "any",
};

// ----- Options shown in the controls -----

export const retryOptions: FilterOption<RetryFilter>[] = [
  { value: "all", label: "Retries: All" },
  { value: "none", label: "No retries" },
  { value: "used", label: "Retrying" },
];

export const billingOptions: FilterOption<BillingFilter>[] = [
  { value: "any", label: "Next billing: Any" },
  { value: "next-7", label: "Next 7 days" },
  { value: "next-30", label: "Next 30 days" },
  { value: "passed", label: "Date passed" },
  { value: "none", label: "Not scheduled" },
];

/** "<allLabel>" plus every different value found in the data, A–Z. */
export function optionsFrom(
  rows: SubscriptionRow[],
  pick: (row: SubscriptionRow) => string,
  allLabel: string,
): FilterOption<string>[] {
  const values = [...new Set(rows.map(pick).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return [{ value: "all", label: allLabel }, ...values.map((v) => ({ value: v, label: v }))];
}

/** Status labels found in the data (the most common first), used for the quick-filter pills. */
export function statusList(rows: SubscriptionRow[]): string[] {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([status]) => status);
}

// ----- The filter functions -----

/** Phone numbers may be typed as 0857…, 62857… or 857…, so compare only the part after 0 / 62. */
function phoneDigits(text: string): string {
  return text.replace(/\D/g, "").replace(/^(62|0)/, "");
}

function matchesSearch(row: SubscriptionRow, query: string): boolean {
  if (!query) return true;
  const text = [row.memberName, row.id, row.memberId, row.clubName, row.packageTitle];
  if (text.some((t) => t.toLowerCase().includes(query))) return true;
  const digits = phoneDigits(query);
  return digits.length >= 3 && phoneDigits(row.phone).includes(digits);
}

/**
 * Members for the top-bar search: matches name, subscription ID, member ID or phone.
 * Exact ID matches come first, then names that start with the query, then the rest (A–Z).
 */
export function searchMembers(rows: SubscriptionRow[], rawQuery: string, limit = 8): SubscriptionRow[] {
  const query = rawQuery.trim().toLowerCase();
  if (query.length < 2) return [];
  const digits = phoneDigits(query);

  const rank = (row: SubscriptionRow): number => {
    if (row.id === query || row.memberId === query) return 0;
    if (row.memberName.toLowerCase().startsWith(query)) return 1;
    return 2;
  };

  return rows
    .filter(
      (row) =>
        [row.memberName, row.id, row.memberId].some((t) => t.toLowerCase().includes(query)) ||
        (digits.length >= 3 && phoneDigits(row.phone).includes(digits)),
    )
    .sort((a, b) => rank(a) - rank(b) || a.memberName.localeCompare(b.memberName))
    .slice(0, limit);
}

function matchesBilling(row: SubscriptionRow, billing: BillingFilter, today: string): boolean {
  const next = row.nextBilling;
  switch (billing) {
    case "any":
      return true;
    case "none":
      return next === null;
    case "passed":
      return next !== null && next < today;
    case "next-7":
      return next !== null && next >= today && next <= addDays(today, 7);
    case "next-30":
      return next !== null && next >= today && next <= addDays(today, 30);
  }
}

/**
 * Applies every filter. `skip` leaves one filter out — used to count how many rows
 * each status pill would show with all the *other* filters applied.
 * `today` (YYYY-MM-DD) is needed for the "next billing" filter.
 */
export function filterRows(
  rows: SubscriptionRow[],
  filters: SubscriptionFilters,
  today: string,
  skip?: "status",
): SubscriptionRow[] {
  const query = filters.search.trim().toLowerCase();
  return rows.filter(
    (r) =>
      matchesSearch(r, query) &&
      (skip === "status" || filters.status === "all" || r.status === filters.status) &&
      (filters.club === "all" || r.clubName === filters.club) &&
      (filters.packageTitle === "all" || r.packageTitle === filters.packageTitle) &&
      (filters.retries === "all" || (filters.retries === "used") === (r.usedRetries > 0)) &&
      matchesBilling(r, filters.billing, today),
  );
}

/** Rows per status (plus "all"), using every filter except the status one. */
export function countByStatus(
  rows: SubscriptionRow[],
  filters: SubscriptionFilters,
  today: string,
): Record<string, number> {
  const base = filterRows(rows, filters, today, "status");
  const counts: Record<string, number> = { all: base.length };
  for (const r of base) counts[r.status] = (counts[r.status] ?? 0) + 1;
  return counts;
}

export function isDefaultFilters(filters: SubscriptionFilters): boolean {
  return (Object.keys(defaultFilters) as (keyof SubscriptionFilters)[]).every(
    (key) => filters[key] === defaultFilters[key],
  );
}

import type {
  Charge,
  DashboardFilters,
  DateRange,
  MembershipTypeFilter,
  RangeId,
  RegionFilter,
  Subscription,
} from "./types";

/**
 * The dummy data is a snapshot, so "today" is fixed.
 * Replace with `new Date()` once the data comes from a real source.
 */
export const REFERENCE_DATE = "2027-06-05";

export const defaultFilters: DashboardFilters = {
  range: "current-month",
  region: "all",
  membershipType: "all",
};

// ----- Options shown in the dropdowns -----

export const rangeOptions: { value: RangeId; label: string }[] = [
  { value: "current-month", label: "1 - 5 Jun 2027" },
  { value: "last-3-months", label: "Last 3 months" },
  { value: "last-6-months", label: "Last 6 months" },
];

export const regionOptions: { value: RegionFilter; label: string }[] = [
  { value: "all", label: "All clubs" },
  { value: "Jakarta", label: "Jakarta clubs" },
  { value: "Bali", label: "Bali clubs" },
];

export const membershipTypeOptions: { value: MembershipTypeFilter; label: string }[] = [
  { value: "all", label: "All membership types" },
  { value: "All Access", label: "All Access" },
  { value: "Single Club", label: "Single Club" },
  { value: "Regional", label: "Regional" },
];

// ----- Date helpers (UTC, so results never depend on the browser's time zone) -----

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonths(iso: string, months: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/** Turns the selected range option into a from/to date pair. */
export function getDateRange(range: RangeId, today: string = REFERENCE_DATE): DateRange {
  switch (range) {
    case "current-month":
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case "last-3-months":
      return { from: addDays(addMonths(today, -3), 1), to: today };
    case "last-6-months":
      return { from: addDays(addMonths(today, -6), 1), to: today };
  }
}

export function isInRange(date: string | undefined, range: DateRange): boolean {
  return date !== undefined && date >= range.from && date <= range.to;
}

// ----- The filter functions -----

/** Club and membership-type filters apply to subscriptions (members). */
export function filterSubscriptions(
  subscriptions: Subscription[],
  filters: Pick<DashboardFilters, "region" | "membershipType">,
): Subscription[] {
  return subscriptions.filter(
    (s) =>
      (filters.region === "all" || s.region === filters.region) &&
      (filters.membershipType === "all" || s.membershipType === filters.membershipType),
  );
}

/** Keeps charges that belong to the given subscriptions and fall due inside the date range. */
export function filterCharges(
  charges: Charge[],
  subscriptions: Subscription[],
  range: DateRange,
): Charge[] {
  const ids = new Set(subscriptions.map((s) => s.id));
  return charges.filter((c) => ids.has(c.subscriptionId) && isInRange(c.dueDate, range));
}

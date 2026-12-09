import type {
  Charge,
  DashboardFilters,
  DateRange,
  MembershipTypeFilter,
  RangeId,
  ClubFilter,
  LiveFilters,
  Subscription,
} from "./types";

/**
 * The dummy data is a snapshot, so "today" is fixed.
 * Replace with `new Date()` once the data comes from a real source.
 */
export const REFERENCE_DATE = "2027-06-05";

export const defaultFilters: DashboardFilters = {
  range: "current-month",
  club: "all",
  membershipType: "all",
};

// ----- Live dashboard filters (month range + club) -----

/** Last day of a month: "2026-12" -> "2026-12-31". */
export function monthEnd(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);
}

/** First day of a month: "2026-12" -> "2026-12-01". */
export function monthStart(month: string): string {
  return `${month}-01`;
}

/** Move a month by `count` months: ("2026-12", -2) -> "2026-10". */
export function addMonthsToKey(month: string, count: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + count, 1)).toISOString().slice(0, 7);
}

/** Quick ranges for the date picker, counted from the month of `today`. Months as "YYYY-MM". */
export function monthPresets(today: string): { label: string; from: string; to: string }[] {
  const now = today.slice(0, 7);
  const year = now.slice(0, 4);
  const lastMonth = addMonthsToKey(now, -1);
  return [
    { label: "This month", from: now, to: now },
    { label: "Last month", from: lastMonth, to: lastMonth },
    { label: "Last 3 months", from: addMonthsToKey(now, -2), to: now },
    { label: "Last 6 months", from: addMonthsToKey(now, -5), to: now },
    { label: "Year to date", from: `${year}-01`, to: now },
    { label: `Full year ${year}`, from: `${year}-01`, to: `${year}-12` },
  ];
}

/** Single-month presets for the dashboard (one month only — keeps the badges API fast). */
export function monthPresetsSingle(today: string): { label: string; from: string; to: string }[] {
  const now = today.slice(0, 7);
  return [
    { label: "This month", from: now, to: now },
    { label: "Last month", from: addMonthsToKey(now, -1), to: addMonthsToKey(now, -1) },
    { label: "2 months ago", from: addMonthsToKey(now, -2), to: addMonthsToKey(now, -2) },
    { label: "3 months ago", from: addMonthsToKey(now, -3), to: addMonthsToKey(now, -3) },
  ];
}

/** Start of the live dashboard: the month of `today`, all clubs. */
export function liveDefaults(today: string): LiveFilters {
  const month = today.slice(0, 7);
  return { range: { from: monthStart(month), to: monthEnd(month) }, club: "all" };
}

// ----- Options shown in the dropdowns -----

export const rangeOptions: { value: RangeId; label: string }[] = [
  { value: "current-month", label: "Current Month" },
  { value: "last-3-months", label: "Last 3 months" },
  { value: "last-6-months", label: "Last 6 months" },
  { value: "year-to-date", label: "Year to Date" },
];

// export const membershipTypeOptions: { value: MembershipTypeFilter; label: string }[] = [
//   { value: "all", label: "All membership types" },
//   { value: "All Access", label: "All Access" },
//   { value: "Single Club", label: "Single Club" },
//   { value: "Regional", label: "Regional" },
// ];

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
    case "year-to-date":
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
  }
}

export function isInRange(date: string | undefined, range: DateRange): boolean {
  return date !== undefined && date >= range.from && date <= range.to;
}

// ----- The filter functions -----

/** Club and membership-type filters apply to subscriptions (members). */
export function filterSubscriptions(
  subscriptions: Subscription[],
  filters: Pick<DashboardFilters, "membershipType">,
): Subscription[] {
  return subscriptions.filter(
    (s) => filters.membershipType === "all" || s.membershipType === filters.membershipType,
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

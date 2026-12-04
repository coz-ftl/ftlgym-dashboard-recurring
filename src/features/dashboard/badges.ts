// Dashboard figures from GET /membership/v1/recurring/dashboard/badges/breakdown?group_by=month_club.
// Plain functions and types only (no server-only code), so the dashboard can use them in the browser.
// The server fetch lives in ./badgesApi.ts.

import type { FilterOption } from "@/components/ui/FilterSelect";
import { formatMonth, formatNumber, formatRupiah } from "./format";
import type { ClubFilter, DateRange, KpiCardData, LiveFilters } from "./types";

/** Collected ÷ expected, in %, that counts as on target. */
export const TARGET_SUCCESS_RATE = 95;

/** How many monthly bars the charts show (ending with the current month). */
export const TREND_MONTHS = 6;

// ----- What the API sends -----

export type BadgeItem = {
  month: string; // "2026-01"
  year: number;
  month_label: string; // "Jan 2026"
  club_id: number; // 0 = no club
  club: string; // "" for club_id 0
  potensi: number; // expected amount, Rupiah
  terbayar: number; // collected, Rupiah
  gagalTerbayar: number; // failed, Rupiah
  memberAktif: number;
  memberGagalTarik: number;
  termination: number;
};

export type BadgeTotals = {
  potensi: number;
  terbayar: number;
  gagalTerbayar: number;
  /** Unique members for the whole period. Not the sum of the rows. */
  memberAktif: number;
  memberGagalTarik: number;
  termination: number;
};

export type BadgesBreakdown = {
  totals: BadgeTotals;
  items: BadgeItem[];
};

// ----- What the dashboard uses -----

export type MonthlyPoint = {
  /** Short x-axis label, e.g. "Jul". */
  month: string;
  /** "2026-07" */
  monthKey: string;
  /** Expected amount for the month, Rupiah. */
  expected: number;
  /** Collected amount for the month, Rupiah. */
  revenue: number;
  /** Collected ÷ expected in %, or null when nothing was expected that month. */
  successRate: number | null;
  /** True when the month is inside the selected date range (used to highlight bars). */
  inRange: boolean;
};

/**
 * Club filter. "all" keeps every row, including club_id 0. A specific club keeps only its own rows,
 * so the club_id 0 rows drop out.
 */
function matchesClub(item: BadgeItem, club: ClubFilter): boolean {
  return club === "all" || String(item.club_id) === club;
}

/**
 * Choices for the Club filter: "All clubs" plus every real club in the data, sorted by name.
 * club_id 0 is not a choice; it only appears under "All clubs".
 */
export function clubOptions(items: BadgeItem[]): FilterOption<ClubFilter>[] {
  const names = new Map<number, string>();
  for (const item of items) {
    if (item.club_id !== 0 && !names.has(item.club_id)) names.set(item.club_id, item.club);
  }
  const clubs = [...names]
    .map(([id, name]) => ({ value: String(id), label: name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return [{ value: "all", label: "All clubs" }, ...clubs];
}

function nextMonthKey(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
}

/** "YYYY-MM" months covered by the selected date range. */
export function monthsInRange({ from, to }: DateRange): Set<string> {
  const end = to.slice(0, 7);
  const months = new Set<string>();
  for (let key = from.slice(0, 7); key <= end; key = nextMonthKey(key)) months.add(key);
  return months;
}

/** The last `count` months as "YYYY-MM", ending with the month of `today`. */
function recentMonthKeys(count: number, today: string): string[] {
  const [year, month] = today.slice(0, 7).split("-").map(Number);
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(year, month - 1 - (count - 1 - i), 1)).toISOString().slice(0, 7),
  );
}

type Sums = { expected: number; collected: number; failed: number };

function sumRows(rows: BadgeItem[]): Sums {
  return rows.reduce<Sums>(
    (sum, row) => ({
      expected: sum.expected + row.potensi,
      collected: sum.collected + row.terbayar,
      failed: sum.failed + row.gagalTerbayar,
    }),
    { expected: 0, collected: 0, failed: 0 },
  );
}

/** One point per month for the two charts (the last TREND_MONTHS months, including the current one). */
export function buildMonthlyPoints(
  items: BadgeItem[],
  filters: LiveFilters,
  today: string,
): MonthlyPoint[] {
  const selected = monthsInRange(filters.range);

  return recentMonthKeys(TREND_MONTHS, today).map((monthKey) => {
    const sums = sumRows(items.filter((i) => i.month === monthKey && matchesClub(i, filters.club)));
    return {
      month: formatMonth(`${monthKey}-01`),
      monthKey,
      expected: sums.expected,
      revenue: sums.collected,
      successRate: sums.expected > 0 ? (sums.collected / sums.expected) * 100 : null,
      inRange: selected.has(monthKey),
    };
  });
}

/**
 * The KPI cards. Money cards add up the months in the selected range (and the club filter).
 * Member cards use the API totals, which cover the whole period and all clubs, so they are only
 * shown when the club filter is "All clubs".
 */
export function buildKpiCards(
  items: BadgeItem[],
  totals: BadgeTotals,
  filters: LiveFilters,
): KpiCardData[] {
  const selected = monthsInRange(filters.range);
  const sums = sumRows(items.filter((i) => selected.has(i.month) && matchesClub(i, filters.club)));
  const allClubs = filters.club === "all";

  const memberCard = (id: string, label: string, value: number): KpiCardData => ({
    id,
    label,
    value: allClubs ? formatNumber(value) : "—",
    note: allClubs ? "All clubs · 2026 total" : "Shown for all clubs only",
    tone: "neutral",
  });

  return [
    { id: "expected", label: "Expected Revenue", value: formatRupiah(sums.expected), tone: "neutral" },
    { id: "collected", label: "Collected Payment", value: formatRupiah(sums.collected), tone: "neutral" },
    { id: "failed", label: "Failed Payment", value: formatRupiah(sums.failed), tone: "neutral" },
    memberCard("active-members", "Active Member", totals.memberAktif),
    memberCard("unpaid-members", "Unpaid Member", totals.memberGagalTarik),
    memberCard("suspended-members", "Suspended Member", totals.termination),
  ];
}

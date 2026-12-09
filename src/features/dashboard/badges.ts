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

export type BadgeMetric = {
  count: number;
  amount: number;
};

export type BadgeItem = {
  month: string; // "2026-01"
  year: number;
  month_label: string; // "Jan 2026"
  club_id: number; // 0 = no club / unknown
  club: string; // "" for club_id 0
  active: BadgeMetric;
  paid: BadgeMetric;
  failed: BadgeMetric;
  freeze: BadgeMetric;
  terminate: BadgeMetric;
};

export type BadgeTotals = {
  active: BadgeMetric;
  paid: BadgeMetric;
  failed: BadgeMetric;
  freeze: BadgeMetric;
  terminate: BadgeMetric;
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
  /** Billing volume for the month (paid + failed), Rupiah. */
  expected: number;
  /** Collected amount for the month, Rupiah. */
  revenue: number;
  /** Collected ÷ (paid + failed) in %, or null when nothing was billed that month. */
  successRate: number | null;
  /** True when the month is inside the selected date range (used to highlight bars). */
  inRange: boolean;
};

const EMPTY_METRIC: BadgeMetric = { count: 0, amount: 0 };

function asMetric(value: unknown): BadgeMetric {
  if (!value || typeof value !== "object") return { ...EMPTY_METRIC };
  const row = value as Record<string, unknown>;
  return {
    count: Number(row.count) || 0,
    amount: Number(row.amount) || 0,
  };
}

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

type MetricSums = {
  active: BadgeMetric;
  paid: BadgeMetric;
  failed: BadgeMetric;
  freeze: BadgeMetric;
  terminate: BadgeMetric;
};

function addMetric(a: unknown, b: unknown): BadgeMetric {
  const left = asMetric(a);
  const right = asMetric(b);
  return { count: left.count + right.count, amount: left.amount + right.amount };
}

function sumRows(rows: BadgeItem[]): MetricSums {
  return rows.reduce<MetricSums>(
    (sum, row) => ({
      active: addMetric(sum.active, row?.active),
      paid: addMetric(sum.paid, row?.paid),
      failed: addMetric(sum.failed, row?.failed),
      freeze: addMetric(sum.freeze, row?.freeze),
      terminate: addMetric(sum.terminate, row?.terminate),
    }),
    {
      active: { ...EMPTY_METRIC },
      paid: { ...EMPTY_METRIC },
      failed: { ...EMPTY_METRIC },
      freeze: { ...EMPTY_METRIC },
      terminate: { ...EMPTY_METRIC },
    },
  );
}

function asTotals(totals: BadgeTotals | null | undefined): BadgeTotals {
  return {
    active: asMetric(totals?.active),
    paid: asMetric(totals?.paid),
    failed: asMetric(totals?.failed),
    freeze: asMetric(totals?.freeze),
    terminate: asMetric(totals?.terminate),
  };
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
    const billed = sums.paid.amount + sums.failed.amount;
    return {
      month: formatMonth(`${monthKey}-01`),
      monthKey,
      expected: billed,
      revenue: sums.paid.amount,
      successRate: billed > 0 ? (sums.paid.amount / billed) * 100 : null,
      inRange: selected.has(monthKey),
    };
  });
}

function metricCard(
  id: string,
  label: string,
  metric: unknown,
  tone: KpiCardData["tone"] = "neutral",
): KpiCardData {
  const safe = asMetric(metric);
  return {
    id,
    label,
    // Big number = count; secondary line = amount (same layout as the design card).
    value: formatNumber(safe.count),
    note: formatRupiah(safe.amount),
    tone,
  };
}

/**
 * The five KPI cards (Active, Paid, Failed, Freeze, Terminate).
 * Layout: label · large count · amount underneath. Follows date range and club filters.
 */
export function buildKpiCards(
  items: BadgeItem[],
  totals: BadgeTotals,
  filters: LiveFilters,
): KpiCardData[] {
  const selected = monthsInRange(filters.range);
  const safeItems = Array.isArray(items) ? items : [];
  const filtered = safeItems.filter((i) => selected.has(i.month) && matchesClub(i, filters.club));
  const safeTotals = asTotals(totals);

  // Prefer API totals when showing every loaded row for all clubs (matches server totals).
  const metrics =
    filters.club === "all" && filtered.length === safeItems.length && safeItems.length > 0
      ? safeTotals
      : sumRows(filtered);

  return [
    metricCard("active", "Active AutoPay members", metrics.active, "success"),
    metricCard("paid", "Paid", metrics.paid, "success"),
    metricCard("failed", "Failed", metrics.failed, "danger"),
    metricCard("freeze", "Freeze", metrics.freeze, "warning"),
    metricCard("terminate", "Terminate", metrics.terminate, "neutral"),
  ];
}

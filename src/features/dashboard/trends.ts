import { filterCharges, filterSubscriptions, getDateRange, isInRange, REFERENCE_DATE } from "./filters";
import { formatMonth } from "./format";
import type { Charge, DashboardFilters, Subscription } from "./types";

/** How many monthly bars the charts show (ending with the month of REFERENCE_DATE). */
export const TREND_MONTHS = 6;

export type MonthlyPoint = {
  /** Short label for the x-axis, e.g. "Jun". */
  month: string;
  /** First day of the month, e.g. "2027-06-01" (also the due date of that month's charges). */
  monthStart: string;
  /** Money collected for the month (Paid + Recovered charges), in Rupiah. */
  revenue: number;
  chargeCount: number;
  /** Share of charges paid on the first attempt (0–100), or null when there were no charges. */
  firstAttemptRate: number | null;
  /** True when the month falls inside the selected date range (used to highlight bars). */
  inRange: boolean;
};

/** ["2027-01-01", ..., "2027-06-01"] — the last `count` month starts up to `today`. */
function recentMonthStarts(count: number, today: string): string[] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)); // 1–12
  const starts: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const index = year * 12 + (month - 1) - i;
    const y = Math.floor(index / 12);
    const m = (index % 12) + 1;
    starts.push(`${y}-${String(m).padStart(2, "0")}-01`);
  }
  return starts;
}

/**
 * One data point per month for the two charts.
 * Club and membership-type filters change the numbers; the date range decides which bars are highlighted.
 */
export function buildMonthlyTrend(
  subscriptions: Subscription[],
  charges: Charge[],
  filters: DashboardFilters,
): MonthlyPoint[] {
  const members = filterSubscriptions(subscriptions, filters);
  const selectedRange = getDateRange(filters.range);

  return recentMonthStarts(TREND_MONTHS, REFERENCE_DATE).map((monthStart) => {
    // "-31" is safe here: dates are compared as text, so it covers every day of the month.
    const monthCharges = filterCharges(charges, members, {
      from: monthStart,
      to: `${monthStart.slice(0, 7)}-31`,
    });
    const collected = monthCharges.filter((c) => c.status !== "Failed");
    const paidFirstTry = monthCharges.filter((c) => c.status === "Paid").length;

    return {
      month: formatMonth(monthStart),
      monthStart,
      revenue: collected.reduce((sum, c) => sum + c.amount, 0),
      chargeCount: monthCharges.length,
      firstAttemptRate: monthCharges.length ? (paidFirstTry / monthCharges.length) * 100 : null,
      inRange: isInRange(monthStart, selectedRange),
    };
  });
}

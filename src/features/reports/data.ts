import type { DateRange } from "@/features/dashboard/types";
import type { ClubPerformanceRow, ReportBar, ReportDefinition } from "./types";

/** Snapshot end date shown in the page description (matches the HTML prototype). */
export const REPORTS_SAMPLE_AS_OF = "24 May 2027";

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May"];

/** The months of the monthly sample series ("YYYY-MM"), in the same order as each report's `labels`. */
export const SAMPLE_MONTHS = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"];

/** Reports that are a single May snapshot (not monthly), so the date range does not change them. */
const SNAPSHOT_REPORT_IDS = new Set(["membership-type", "club"]);

/**
 * Dummy report catalogue from the B14-Reports prototype.
 * Values are illustrative — no report API yet.
 */
export const reports: ReportDefinition[] = [
  {
    id: "active",
    name: "Active Subscriptions",
    unit: "Members with AutoPay on, end of month",
    labels: MONTHS,
    values: [412, 856, 1240, 1611, 2057, 2184],
    suffix: "",
    note: "",
  },
  {
    id: "registrations",
    name: "New Registrations",
    unit: "New AutoPay sign-ups per month",
    labels: MONTHS,
    values: [412, 468, 421, 404, 489, 203],
    suffix: "",
    note: "May is month-to-date.",
  },
  {
    id: "mrr",
    name: "Monthly Recurring Revenue",
    unit: "Rp million",
    labels: MONTHS,
    values: [214, 431, 612, 794, 1030, 1089],
    suffix: "",
    note: "",
  },
  {
    id: "success",
    name: "Payment Success Rate",
    unit: "First-attempt success, %",
    labels: MONTHS,
    values: [93.8, 94.2, 93.6, 94.9, 94.7, 95.1],
    suffix: "%",
    note: "Target 95%.",
  },
  {
    id: "failure",
    name: "Payment Failure Rate",
    unit: "Failed first attempts, %",
    labels: MONTHS,
    values: [6.2, 5.8, 6.4, 5.1, 5.3, 4.9],
    suffix: "%",
    note: "",
  },
  {
    id: "recovery",
    name: "Payment Recovery Rate",
    unit: "Failed payments recovered within grace, %",
    labels: MONTHS,
    values: [68, 71, 70, 74, 73, 76],
    suffix: "%",
    note: "",
  },
  {
    id: "suspension",
    name: "Suspension Rate",
    unit: "Suspended members, % of active",
    labels: MONTHS,
    values: [1.2, 1.0, 1.1, 0.8, 0.7, 0.4],
    suffix: "%",
    note: "",
  },
  {
    id: "cancellation",
    name: "Cancellation Rate",
    unit: "AutoPay turned off, % of active",
    labels: MONTHS,
    values: [0.9, 1.1, 1.3, 1.2, 1.4, 1.4],
    suffix: "%",
    note: "",
  },
  {
    id: "membership-type",
    name: "Membership Type Performance",
    unit: "Active subscriptions by plan type, May",
    labels: ["Blue", "Ultra"],
    values: [1468, 716],
    suffix: "",
    note: "",
  },
  {
    id: "club",
    name: "Club Performance",
    unit: "Active subscriptions by club, May",
    labels: ["Kemang", "PIK", "Senopati", "BSD", "K. Gading", "Canggu"],
    values: [312, 286, 254, 231, 219, 174],
    suffix: "",
    note: "",
  },
];

export const DEFAULT_REPORT_ID = "mrr";

/** Top clubs by active subscriptions — May 2027 sample. */
export const clubPerformance: ClubPerformanceRow[] = [
  {
    club: "FTL Gym Kemang",
    active: "312",
    mrr: "Rp155.688.000",
    success: "95,8%",
    recovery: "81%",
    cancellation: "1,0%",
  },
  {
    club: "FTL Gym PIK",
    active: "286",
    mrr: "Rp136.214.000",
    success: "95,2%",
    recovery: "78%",
    cancellation: "1,4%",
  },
  {
    club: "FTL Gym Senopati",
    active: "254",
    mrr: "Rp124.746.000",
    success: "94,6%",
    recovery: "74%",
    cancellation: "1,6%",
  },
  {
    club: "FTL Gym BSD",
    active: "231",
    mrr: "Rp113.469.000",
    success: "94,9%",
    recovery: "72%",
    cancellation: "1,3%",
  },
  {
    club: "FTL Gym Kelapa Gading",
    active: "219",
    mrr: "Rp107.781.000",
    success: "94,1%",
    recovery: "75%",
    cancellation: "1,8%",
  },
  {
    club: "FTL Gym Canggu",
    active: "174",
    mrr: "Rp95.526.000",
    success: "96,0%",
    recovery: "83%",
    cancellation: "0,9%",
  },
];

/** Format a report value the same way as the prototype (id-ID counts, comma decimals for %). */
export function formatReportValue(value: number, suffix: string): string {
  if (suffix) {
    return String(value).replace(".", ",") + suffix;
  }
  return value.toLocaleString("id-ID");
}

/** Build bar chart points scaled to a 170px max height. */
export function buildReportBars(report: ReportDefinition): ReportBar[] {
  const max = Math.max(...report.values, 1);
  return report.values.map((value, index) => ({
    label: report.labels[index] ?? "",
    display: formatReportValue(value, report.suffix),
    height: `${Math.max(6, Math.round((value / max) * 170))}px`,
  }));
}

/**
 * Keeps only the months inside the date range (whole months, as on the dashboard).
 * Snapshot reports are returned with a note instead, because the range does not apply to them.
 */
export function filterReportByRange(report: ReportDefinition, range: DateRange): ReportDefinition {
  if (SNAPSHOT_REPORT_IDS.has(report.id)) {
    return { ...report, note: "May 2027 snapshot. The date range does not change this report." };
  }
  const from = range.from.slice(0, 7);
  const to = range.to.slice(0, 7);
  const keep = SAMPLE_MONTHS.flatMap((month, index) => (month >= from && month <= to ? [index] : []));
  return {
    ...report,
    labels: keep.map((index) => report.labels[index] ?? ""),
    values: keep.map((index) => report.values[index] ?? 0),
  };
}

export function getReport(id: string): ReportDefinition {
  return reports.find((r) => r.id === id) ?? reports.find((r) => r.id === DEFAULT_REPORT_ID)!;
}

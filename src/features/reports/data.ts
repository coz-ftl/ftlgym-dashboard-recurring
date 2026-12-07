import type { DateRange } from "@/features/dashboard/types";
import type { ReportBar, ReportDefinition } from "./types";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const SNAPSHOT_NOTE = "A snapshot. The date range does not change this report.";

/** A category report (clubs, plan types) shows only this many of its highest values in the chart. */
export const CHART_CATEGORY_LIMIT = 5;

/** "Jul 2026" -> "2026-07", or null when the label is not a month (plan types, club names). */
export function monthKeyFromLabel(label: string): string | null {
  const [name, year] = label.split(" ");
  const index = SHORT_MONTHS.indexOf(name ?? "");
  return index >= 0 && /^\d{4}$/.test(year ?? "") ? `${year}-${String(index + 1).padStart(2, "0")}` : null;
}

/** True when the report is a monthly series (every label is a month). */
export function isMonthly(report: ReportDefinition): boolean {
  return report.labels.length > 0 && report.labels.every((label) => monthKeyFromLabel(label) !== null);
}

/** Formats a report value: counts with id-ID separators, percentages with a comma decimal. */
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

/** The report with this id, or the fallback id, or the first report. */
export function pickReport(reports: ReportDefinition[], id: string, fallbackId: string): ReportDefinition | undefined {
  return reports.find((r) => r.id === id) ?? reports.find((r) => r.id === fallbackId) ?? reports[0];
}

/**
 * Keeps only the months inside the date range (whole months, as on the dashboard).
 * A category report (plan types, clubs) is a snapshot: it is returned unchanged, with a note
 * that the range does not apply.
 */
export function filterReportByRange(report: ReportDefinition, range: DateRange): ReportDefinition {
  if (!isMonthly(report)) {
    return { ...report, note: report.note ? `${report.note} ${SNAPSHOT_NOTE}` : SNAPSHOT_NOTE };
  }

  const from = range.from.slice(0, 7);
  const to = range.to.slice(0, 7);
  const keep = report.labels.flatMap((label, index) => {
    const key = monthKeyFromLabel(label);
    return key !== null && key >= from && key <= to ? [index] : [];
  });
  return {
    ...report,
    labels: keep.map((index) => report.labels[index] ?? ""),
    values: keep.map((index) => report.values[index] ?? 0),
  };
}

/**
 * For the chart only: a category report with more labels than the limit shows its highest values,
 * highest first. The table below the chart still lists every item.
 */
export function limitForChart(report: ReportDefinition): ReportDefinition {
  if (isMonthly(report) || report.labels.length <= CHART_CATEGORY_LIMIT) return report;

  const ranked = report.labels
    .map((label, index) => ({ label, value: report.values[index] ?? 0 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, CHART_CATEGORY_LIMIT);
  const note = `Showing the ${CHART_CATEGORY_LIMIT} highest of ${report.labels.length}. The full list is in the table below.`;
  return {
    ...report,
    labels: ranked.map((item) => item.label),
    values: ranked.map((item) => item.value),
    note: report.note ? `${report.note} ${note}` : note,
  };
}

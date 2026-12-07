"use client";

import { useEffect, useMemo, useState } from "react";
import { MonthRangePicker, rangeLabel, type MonthRange } from "@/components/ui/MonthRangePicker";
import { PageHeader } from "@/components/ui/PageHeader";
import { liveDefaults, monthEnd, monthPresets, monthStart } from "@/features/dashboard/filters";
import type { DateRange } from "@/features/dashboard/types";
import { downloadBlob } from "@/lib/download";
import { buildReportBars, filterReportByRange, limitForChart, pickReport } from "../data";
import { exportReportsPdf, exportReportsXlsx } from "../export";
import type { ReportsPayload } from "../types";
import { ClubPerformanceTable } from "./ClubPerformanceTable";
import { ReportChart } from "./ReportChart";
import { ReportNav } from "./ReportNav";

type Props = {
  /** The report set from the reports API. */
  data: ReportsPayload;
  /** Today's date in Jakarta (YYYY-MM-DD). The date range starts on this month, like the dashboard. */
  today: string;
};

type Toast = { text: string; error: boolean };

const actionButton =
  "h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-60 disabled:hover:bg-white";

/**
 * Reports & Analytics. The reports come from the reports API (see ReportsData).
 * The date range uses the same picker and presets as the dashboard.
 * Export XLSX / PDF download every report for the selected range (see ../export.ts).
 * Schedule email only shows a toast until there is an API for it.
 */
export function ReportsView({ data, today }: Props) {
  // Same default as the dashboard: the current month.
  const defaultRange = useMemo(() => liveDefaults(today).range, [today]);
  const [range, setRange] = useState<DateRange>(defaultRange);
  const [selectedId, setSelectedId] = useState(data.defaultReportId);
  const [toast, setToast] = useState<Toast | null>(null);
  const [exporting, setExporting] = useState<"xlsx" | "pdf" | null>(null);

  const base = useMemo(
    () => pickReport(data.reports, selectedId, data.defaultReportId),
    [data.reports, data.defaultReportId, selectedId],
  );
  const report = useMemo(() => (base ? filterReportByRange(base, range) : undefined), [base, range]);
  // The chart shows at most a few highest items of a category report; the table keeps the full list.
  const shown = useMemo(() => (report ? limitForChart(report) : undefined), [report]);
  const bars = useMemo(() => (shown ? buildReportBars(shown) : []), [shown]);

  // Same months and quick ranges as the dashboard's date picker.
  const months: MonthRange = { from: range.from.slice(0, 7), to: range.to.slice(0, 7) };
  const presets = monthPresets(today).map(({ label, from, to }) => ({ label, range: { from, to } }));

  // The period the API data covers, e.g. "Jul 2026 – Dec 2026".
  const period = data.monthFrom && data.monthTo ? rangeLabel({ from: data.monthFrom, to: data.monthTo }) : null;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.error ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function runExport(kind: "xlsx" | "pdf") {
    if (exporting) return;
    setExporting(kind);
    try {
      const input = { reports: data.reports, clubPerformance: data.clubPerformance, range, generatedOn: today };
      const { filename, blob } = kind === "xlsx" ? await exportReportsXlsx(input) : await exportReportsPdf(input);
      downloadBlob(filename, blob);
      setToast({ text: `Exported ${filename}`, error: false });
    } catch (error) {
      setToast({
        text: error instanceof Error && error.message ? `Export failed: ${error.message}` : "Export failed.",
        error: true,
      });
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Reports & Analytics"
          description={`AutoPay performance by month, membership type and club.${period ? ` Data from ${period}.` : ""}`}
        />
        <div className="flex flex-wrap gap-2">
          <MonthRangePicker
            label="Date range"
            value={months}
            onChange={(next: MonthRange) => setRange({ from: monthStart(next.from), to: monthEnd(next.to) })}
            presets={presets}
          />
          <button
            type="button"
            onClick={() => setToast({ text: "Email schedule saved for this report set.", error: false })}
            className={actionButton}
          >
            Schedule email
          </button>
          <button
            type="button"
            onClick={() => void runExport("xlsx")}
            disabled={exporting !== null}
            title="Download every report for the selected date range as an Excel file"
            className={actionButton}
          >
            {exporting === "xlsx" ? "Exporting…" : "Export XLSX"}
          </button>
          <button
            type="button"
            onClick={() => void runExport("pdf")}
            disabled={exporting !== null}
            title="Download every report for the selected date range as a PDF"
            className={actionButton}
          >
            {exporting === "pdf" ? "Exporting…" : "Export PDF"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <ReportNav reports={data.reports} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          {shown ? (
            <ReportChart report={shown} bars={bars} />
          ) : (
            <p className="m-0 rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate">
              The API returned no reports.
            </p>
          )}
          <ClubPerformanceTable rows={data.clubPerformance} />
        </div>
      </div>

      {toast ? (
        <div
          role={toast.error ? "alert" : "status"}
          className={`fixed top-20 right-8 z-30 flex max-w-[380px] items-center gap-2.5 rounded-[10px] px-4 py-3 text-[13px] leading-5 text-white shadow-[0_12px_24px_rgba(16,24,40,0.2)] ${
            toast.error ? "bg-danger" : "bg-navy-900"
          }`}
        >
          <svg
            className="flex-none"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke={toast.error ? "#FFFFFF" : "#7EE2A8"}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {toast.error ? <path d="M12 8v5M12 16.5h.01" /> : <path d="M5 12l5 5L20 7" />}
          </svg>
          <span>{toast.text}</span>
        </div>
      ) : null}
    </div>
  );
}

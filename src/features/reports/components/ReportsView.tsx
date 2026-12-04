"use client";

import { useEffect, useMemo, useState } from "react";
import { MonthRangePicker, type MonthRange } from "@/components/ui/MonthRangePicker";
import { PageHeader } from "@/components/ui/PageHeader";
import { liveDefaults, monthEnd, monthPresets, monthStart } from "@/features/dashboard/filters";
import type { DateRange } from "@/features/dashboard/types";
import {
  buildReportBars,
  clubPerformance,
  DEFAULT_REPORT_ID,
  filterReportByRange,
  getReport,
  REPORTS_SAMPLE_AS_OF,
  reports,
} from "../data";
import { ClubPerformanceTable } from "./ClubPerformanceTable";
import { ReportChart } from "./ReportChart";
import { ReportNav } from "./ReportNav";

type Props = {
  /** Today's date in Jakarta (YYYY-MM-DD). The date range starts on this month, like the dashboard. */
  today: string;
};

/**
 * Reports & Analytics — sample data from the B14 prototype.
 * The date range uses the same picker and presets as the dashboard.
 * Schedule / export actions only show a toast until real report APIs exist.
 */
export function ReportsView({ today }: Props) {
  // Same default as the dashboard: the current month.
  const defaultRange = useMemo(() => liveDefaults(today).range, [today]);
  const [range, setRange] = useState<DateRange>(defaultRange);
  const [selectedId, setSelectedId] = useState(DEFAULT_REPORT_ID);
  const [toast, setToast] = useState("");

  const report = useMemo(() => filterReportByRange(getReport(selectedId), range), [selectedId, range]);
  const bars = useMemo(() => buildReportBars(report), [report]);

  // Same months and quick ranges as the dashboard's date picker.
  const months: MonthRange = { from: range.from.slice(0, 7), to: range.to.slice(0, 7) };
  const presets = monthPresets(today).map(({ label, from, to }) => ({ label, range: { from, to } }));

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Reports & Analytics"
          description={`AutoPay performance by month, membership type and club. Sample data to ${REPORTS_SAMPLE_AS_OF}.`}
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
            onClick={() => setToast("Email schedule saved for this report set.")}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg"
          >
            Schedule email
          </button>
          <button
            type="button"
            onClick={() => setToast(`Exported ${report.name} as XLSX (sample).`)}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg"
          >
            Export XLSX
          </button>
          <button
            type="button"
            onClick={() => setToast(`Exported ${report.name} as PDF (sample).`)}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg"
          >
            Export PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <ReportNav reports={reports} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          <ReportChart report={report} bars={bars} />
          <ClubPerformanceTable rows={clubPerformance} />
        </div>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed top-20 right-8 z-30 flex max-w-[380px] items-center gap-2.5 rounded-[10px] bg-navy-900 px-4 py-3 text-[13px] leading-5 text-white shadow-[0_12px_24px_rgba(16,24,40,0.2)]"
        >
          <svg
            className="flex-none"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#7EE2A8"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
          <span>{toast}</span>
        </div>
      ) : null}
    </div>
  );
}

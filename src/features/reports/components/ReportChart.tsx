import { formatReportValue, isMonthly } from "../data";
import type { ReportBar, ReportDefinition } from "../types";

type Props = {
  report: ReportDefinition;
  bars: ReportBar[];
};

/** Selected report summary + simple bar chart (prototype style). */
export function ReportChart({ report, bars }: Props) {
  // Monthly: the header shows the latest month. Category: it shows the highest item (the first bar).
  const monthly = isMonthly(report);
  const headIndex = monthly ? bars.length - 1 : 0;
  const head = bars[headIndex];

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-white px-[22px] py-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="m-0 text-lg font-bold">{report.name}</h2>
          <span className="text-[13px] text-slate">{report.unit}</span>
        </div>
        {head && (
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate">{monthly ? head.label : `Highest: ${head.label}`}</span>
            <span className="text-2xl font-extrabold tabular-nums">
              {formatReportValue(report.values[headIndex] ?? 0, report.suffix)}
            </span>
          </div>
        )}
      </div>

      {bars.length === 0 ? (
        <p className="m-0 flex h-[220px] items-center justify-center border-b border-line text-sm text-slate">
          No data in this date range.
        </p>
      ) : (
        <>
          <div className="flex h-[220px] items-end gap-3.5 border-b border-line">
            {bars.map((bar) => (
              <div key={bar.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-xs font-bold tabular-nums">{bar.display}</span>
                <span
                  aria-hidden="true"
                  className="w-full max-w-14 rounded-t-md bg-blue-600"
                  style={{ height: bar.height }}
                />
              </div>
            ))}
          </div>

          <div className="flex gap-3.5">
            {bars.map((bar) => (
              <span key={bar.label} className="flex-1 truncate text-center text-xs text-slate" title={bar.label}>
                {bar.label}
              </span>
            ))}
          </div>
        </>
      )}

      {report.note ? <span className="text-xs text-slate">{report.note}</span> : null}
    </section>
  );
}

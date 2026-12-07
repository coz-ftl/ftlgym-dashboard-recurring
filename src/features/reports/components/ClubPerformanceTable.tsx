import type { ClubPerformanceRow } from "../types";

type Props = {
  rows: ClubPerformanceRow[];
};

/** Club breakdown table shown under the selected report chart. */
export function ClubPerformanceTable({ rows }: Props) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
        <h2 className="m-0 text-base font-bold">Club performance</h2>
        <span className="text-xs text-slate">Current snapshot by club · not changed by the date range</span>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))] gap-3 bg-field-bg px-5 py-2.5 text-xs font-semibold text-slate">
            <span>Club</span>
            <span className="text-right">Active</span>
            <span className="text-right">MRR</span>
            <span className="text-right">Success</span>
            <span className="text-right">Recovery</span>
            <span className="text-right">Cancellation</span>
          </div>
          {rows.map((row) => (
            <div
              key={row.club}
              className="grid grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))] gap-3 border-t border-line-soft px-5 py-[11px] text-[13px] tabular-nums"
            >
              <span className="font-semibold">{row.club}</span>
              <span className="text-right">{row.active}</span>
              <span className="text-right">{row.mrr}</span>
              <span className="text-right">{row.success}</span>
              <span className="text-right">{row.recovery}</span>
              <span className="text-right">{row.cancellation}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

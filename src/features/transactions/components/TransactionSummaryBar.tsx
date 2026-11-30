import { formatRupiah } from "@/features/dashboard/format";
import type { TransactionSummary } from "../types";

/** One-line totals for the transactions that match the filters. */
export function TransactionSummaryBar({ summary, phrase }: { summary: TransactionSummary; phrase: string }) {
  const reconciliation = [
    summary.pendingSettlement > 0 ? `${summary.pendingSettlement} pending settlement` : "",
    summary.unmatched > 0 ? `${summary.unmatched} unmatched` : "",
  ].filter(Boolean);

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl border border-line bg-white px-4 py-3 text-[13px] text-heading">
      <span>
        <strong className="tabular-nums">{formatRupiah(summary.collected)}</strong> collected {phrase}
      </span>
      {summary.counts.map(([status, count]) => (
        <span key={status} className="tabular-nums">
          {count} {status.toLowerCase()}
        </span>
      ))}
      {summary.reconcilable > 0 && (
        <span>Reconciliation: {reconciliation.length > 0 ? reconciliation.join(", ") : "all settled"}</span>
      )}
    </div>
  );
}

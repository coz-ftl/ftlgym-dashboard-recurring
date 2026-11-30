import { formatRupiah } from "@/features/dashboard/format";
import { PAYMENT_STATUSES } from "../filters";
import type { TransactionSummary } from "../types";

/** One-line totals for the transactions that match the filters. */
export function TransactionSummaryBar({ summary, phrase }: { summary: TransactionSummary; phrase: string }) {
  // Only statuses that actually occur, e.g. "62 paid · 14 failed".
  const counts = PAYMENT_STATUSES.filter((s) => summary.counts[s] > 0).map(
    (s) => `${summary.counts[s]} ${s.toLowerCase()}`,
  );

  const reconciliation = [
    summary.pendingSettlement > 0 ? `${summary.pendingSettlement} pending settlement` : "",
    summary.unmatched > 0 ? `${summary.unmatched} unmatched` : "",
  ].filter(Boolean);

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl border border-line bg-white px-4 py-3 text-[13px] text-heading">
      <span>
        <strong className="tabular-nums">{formatRupiah(summary.collected)}</strong> collected {phrase}
      </span>
      {counts.map((text) => (
        <span key={text} className="tabular-nums">
          {text}
        </span>
      ))}
      {summary.reconcilable > 0 && (
        <span>Reconciliation: {reconciliation.length > 0 ? reconciliation.join(", ") : "all settled"}</span>
      )}
    </div>
  );
}

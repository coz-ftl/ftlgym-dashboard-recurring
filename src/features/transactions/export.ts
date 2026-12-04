import type { TransactionExport } from "@/features/dashboard/export";
import { slug, toCsv } from "@/lib/csv";
import { attemptLabel, methodLabel, periodLabel } from "./display";
import type { Transaction, TransactionFilters } from "./types";

const HEADER = [
  "Transaction ID",
  "Payment date",
  "Subscription ID",
  "Member",
  "GymMaster ID",
  "Club",
  "Package",
  "Amount (Rp)",
  "Method",
  "Status",
  "Gateway ref",
  "Reconciliation",
  "Attempt",
  "Cycle date",
  "Period",
  "Failure reason",
];

/** The transactions that match the current filters, as CSV text plus a file name that says which filters were used. */
export function buildTransactionsExport(rows: Transaction[], filters: TransactionFilters): TransactionExport {
  const parts = ["autopay-transactions", `${filters.range.from}_to_${filters.range.to}`];
  if (filters.club !== "all") parts.push(slug(filters.club));
  if (filters.status !== "all") parts.push(slug(filters.status));
  const lines: (string | number)[][] = [
    HEADER,
    ...rows.map((t) => [
      t.id,
      t.paidAt,
      t.subscriptionId,
      t.memberName,
      t.gymmasterId,
      t.club,
      t.packageTitle,
      t.amount,
      methodLabel(t),
      t.status,
      t.gatewayRef,
      t.reconciliation,
      attemptLabel(t.attempt),
      t.cycleDate,
      periodLabel(t.cycleDate),
      t.failureReason,
    ]),
  ];

  return { filename: `${parts.join("_")}.csv`, csv: toCsv(lines), rowCount: rows.length };
}

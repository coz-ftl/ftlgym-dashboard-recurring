import { slug, toCsv } from "@/lib/csv";
import { filterTransactions } from "./lists";
import { getDateRange } from "./filters";
import type { Charge, DashboardFilters, Subscription } from "./types";

const HEADER = [
  "Charge ID",
  "Due date",
  "Member",
  "Subscription ID",
  "Club",
  "Region",
  "Membership type",
  "Plan",
  "Amount (Rp)",
  "Status",
];

export type TransactionExport = { filename: string; csv: string; rowCount: number };

/** Every transaction that matches the current filters, as CSV text plus a file name. */
export function buildTransactionExport(
  subscriptions: Subscription[],
  charges: Charge[],
  filters: DashboardFilters,
): TransactionExport {
  const rows = filterTransactions(subscriptions, charges, filters);
  const range = getDateRange(filters.range);

  const lines: (string | number)[][] = [
    HEADER,
    ...rows.map(({ charge, subscription }) => [
      charge.id,
      charge.dueDate,
      subscription.memberName,
      subscription.id,
      subscription.club,
      subscription.region,
      subscription.membershipType,
      subscription.plan,
      charge.amount,
      charge.status,
    ]),
  ];

  const parts = ["autopay-transactions", range.from, "to", range.to];
  if (filters.region !== "all") parts.push(slug(filters.region));
  if (filters.membershipType !== "all") parts.push(slug(filters.membershipType));

  return {
    filename: `${parts.join("_")}.csv`,
    csv: toCsv(lines),
    rowCount: rows.length,
  };
}

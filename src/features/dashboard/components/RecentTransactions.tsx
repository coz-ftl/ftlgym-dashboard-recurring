import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import { formatRupiah, formatShortDate } from "../format";
import type { TransactionRow } from "../lists";
import type { ChargeStatus } from "../types";
import { ListCard } from "./ListCard";

const statusTone: Record<ChargeStatus, PillTone> = {
  Paid: "success",
  Recovered: "info",
  Failed: "danger",
};

export function RecentTransactions({ rows }: { rows: TransactionRow[] }) {
  return (
    <ListCard
      title="Recent transactions"
      linkLabel="View all"
      href="/transactions"
      emptyText={rows.length === 0 ? "No transactions for this selection" : undefined}
    >
      {rows.map((row) => (
        <li
          key={row.id}
          className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] items-center gap-3 border-t border-line-soft px-5 py-[11px]"
        >
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{row.memberName}</span>
            <span className="truncate text-xs text-slate">
              {row.club} · due {formatShortDate(row.dueDate)}
            </span>
          </div>
          <span className="text-right text-[13px] font-bold tabular-nums">{formatRupiah(row.amount)}</span>
          <StatusPill label={row.status} tone={statusTone[row.status]} />
        </li>
      ))}
    </ListCard>
  );
}

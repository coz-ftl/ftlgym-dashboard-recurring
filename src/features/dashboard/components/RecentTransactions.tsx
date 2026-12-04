import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime, formatRupiah } from "../format";
import type { RecentTransactionRow } from "../liveLists";
import { ListCard } from "./ListCard";

export function RecentTransactions({
  rows,
  notice,
}: {
  rows: RecentTransactionRow[];
  notice?: React.ReactNode;
}) {
  return (
    <ListCard
      title="Recent transactions"
      linkLabel="View all"
      href="/transactions"
      notice={notice}
      emptyText={rows.length === 0 ? "No transactions yet" : undefined}
    >
      {rows.map((row) => (
        <li
          key={row.id}
          className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] items-center gap-3 border-t border-line-soft px-5 py-[11px]"
        >
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{row.memberName}</span>
            <span className="truncate text-xs text-slate">
              {row.club}
              {row.paidAt ? ` · ${formatDateTime(row.paidAt)}` : ""}
            </span>
          </div>
          <span className="text-right text-[13px] font-bold tabular-nums">{formatRupiah(row.amount)}</span>
          <StatusPill label={row.status} tone={row.tone} />
        </li>
      ))}
    </ListCard>
  );
}

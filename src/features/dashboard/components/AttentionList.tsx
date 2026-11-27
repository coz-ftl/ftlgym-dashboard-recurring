import Link from "next/link";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import type { AttentionList as AttentionListData, AttentionRow } from "../lists";
import { ListCard } from "./ListCard";

const statusTone: Record<AttentionRow["status"], PillTone> = {
  "Grace Period": "warning",
  Suspended: "danger",
};

export function AttentionList({ rows, total }: AttentionListData) {
  return (
    <ListCard
      title="Members requiring attention"
      linkLabel={total > rows.length ? `Recovery queue (${total})` : "Recovery queue"}
      href="/recovery-queue"
      emptyText={rows.length === 0 ? "No members need attention for this selection" : undefined}
    >
      {rows.map((row) => (
        <li
          key={row.subscriptionId}
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line-soft px-5 py-[11px]"
        >
          <div className="flex min-w-0 flex-[1_1_220px] flex-col">
            <span className="text-sm font-semibold">{row.memberName}</span>
            <span className="text-xs text-slate">{[row.issue, row.when].filter(Boolean).join(" · ")}</span>
          </div>
          <StatusPill label={row.status} tone={statusTone[row.status]} />
          <Link
            href={`/subscriptions/${row.subscriptionId}`}
            aria-label={`Open subscription of ${row.memberName}`}
            className="px-1 py-2 text-[13px] font-semibold text-blue-600 hover:underline"
          >
            Open
          </Link>
        </li>
      ))}
    </ListCard>
  );
}

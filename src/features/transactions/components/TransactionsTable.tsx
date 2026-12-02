import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime, formatRupiah } from "@/features/dashboard/format";
import { methodLabel, paymentTone, reconciliationTone } from "../display";
import type { Transaction } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";

type Props = {
  rows: Transaction[];
  /** The row whose details are shown below the table. */
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function TransactionsTable({ rows, selectedId, onSelect }: Props) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[1180px] border-collapse text-[13px]">
        <caption className="sr-only">Transaction list</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={th}>Transaction ID</th>
            <th scope="col" className={th}>Subscription ID</th>
            <th scope="col" className={th}>Member</th>
            <th scope="col" className={th}>Club</th>
            <th scope="col" className={`${th} text-right`}>Amount</th>
            <th scope="col" className={th}>Payment date</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>Gateway ref</th>
            <th scope="col" className={th}>Reconciliation</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const selected = t.id === selectedId;
            return (
              <tr key={t.id} className={`border-t border-line-soft ${selected ? "bg-blue-50" : ""}`}>
                <td className={`${td} whitespace-nowrap`}>
                  <button
                    type="button"
                    onClick={() => onSelect(t.id)}
                    aria-current={selected ? "true" : undefined}
                    aria-label={`Show details of transaction ${t.id}`}
                    className="cursor-pointer border-0 bg-transparent p-0 text-left text-[13px] font-bold text-blue-600 tabular-nums hover:underline"
                  >
                    {t.id}
                  </button>
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  <Link
                    href={`/subscriptions/${t.subscriptionId}`}
                    prefetch={false}
                    className="text-slate tabular-nums no-underline hover:text-blue-600 hover:underline"
                  >
                    {t.subscriptionId}
                  </Link>
                </td>
                <td className={`${td} max-w-[240px] font-semibold`}>{t.memberName}</td>
                <td className={`${td} whitespace-nowrap text-heading`}>{t.club}</td>
                <td className={`${td} text-right font-bold whitespace-nowrap tabular-nums`}>
                  {formatRupiah(t.amount)}
                </td>
                <td className={`${td} whitespace-nowrap text-heading`}>
                  {t.paidAt ? formatDateTime(t.paidAt) : "—"}
                </td>
                <td className={td}>
                  <StatusPill label={t.status} tone={paymentTone(t.status)} />
                </td>
                <td className={`${td} whitespace-nowrap text-slate tabular-nums`}>{t.gatewayRef || "—"}</td>
                <td className={td}>
                  {t.reconciliation ? (
                    <StatusPill label={t.reconciliation} tone={reconciliationTone(t.reconciliation)} />
                  ) : (
                    <span className="text-slate">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="m-0 border-t border-line-soft px-4 py-8 text-center text-sm text-slate">
          No transactions match these filters.
        </p>
      )}
    </div>
  );
}

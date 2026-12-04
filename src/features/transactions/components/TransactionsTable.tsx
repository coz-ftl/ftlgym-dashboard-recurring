import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime, formatRupiah } from "@/features/dashboard/format";
import { paymentTone } from "../display";
import type { Transaction } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";
const line = "text-[11px] leading-4 text-slate";

type Props = {
  rows: Transaction[];
  /** The row whose details are shown below the table. */
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function TransactionsTable({ rows, selectedId, onSelect }: Props) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Transaction list</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={th}>
              Transaction ID
            </th>
            <th scope="col" className={th}>
              Member
            </th>
            <th scope="col" className={th}>
              Payment
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={`${th} sticky right-0 bg-field-bg text-right`}>
              Actions
            </th>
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
                <td className={td}>
                  <Link
                    href={`/subscriptions/${t.subscriptionId}`}
                    prefetch={false}
                    className="text-sm font-bold text-ink no-underline hover:underline"
                  >
                    {t.memberName || "—"}
                  </Link>
                  <div className={line}>
                    Subscription : <b>{t.subscriptionId}</b>
                  </div>
                  <div className={line}>
                    MC : <b>{t.userName || "—"}</b>
                  </div>
                  <div className={line}>
                    Club : <b>{t.club || "—"}</b>
                  </div>
                </td>
                <td className={td}>
                  <div className="text-heading">
                    Amount : <b className="tabular-nums">{formatRupiah(t.amount)}</b>
                  </div>
                  <div className={line}>
                    Date Transaction : <b>{t.paidAt ? formatDateTime(t.paidAt) : "—"}</b>
                  </div>
                  <div className={line}>
                    Ref : <b className="font-mono">{t.gatewayRef || "—"}</b>
                  </div>
                </td>
                <td className={td}>
                  {t.status ? (
                    <StatusPill label={t.status} tone={paymentTone(t.status)} />
                  ) : (
                    <span className="text-slate">—</span>
                  )}
                </td>
                <td className={`${td} sticky right-0 text-right ${selected ? "bg-blue-50" : "bg-white"}`}>
                  <button
                    type="button"
                    onClick={() => onSelect(t.id)}
                    aria-current={selected ? "true" : undefined}
                    className="inline-flex h-8 items-center rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg"
                  >
                    View
                  </button>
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

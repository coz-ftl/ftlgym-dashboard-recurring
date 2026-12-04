import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDate, formatRupiah } from "@/features/dashboard/format";
import { statusTone } from "../status";
import type { SubscriptionRow } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";

export function SubscriptionsTable({ rows }: { rows: SubscriptionRow[] }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Subscription list</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={th}>Member</th>
            <th scope="col" className={th}>Package</th>
            <th scope="col" className={th}>Subscription date</th>
            <th scope="col" className={`${th} text-center`}>Cycles used</th>
            <th scope="col" className={`${th} text-center`}>Retries</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={`${th} sticky right-0 bg-field-bg text-right`}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line-soft">
              {/* <td className={`${td} whitespace-nowrap text-slate tabular-nums`}>{row.id}</td> */}
              <td className={`${td} max-w-[220px]`}>
                <Link
                  href={`/subscriptions/${row.id}`}
                  prefetch={false}
                  className="block truncate text-sm font-bold text-ink no-underline hover:underline"
                >
                  {row.memberName || "—"}
                </Link>
                {row.clubName && <div className="text-xs text-slate tabular-nums">{row.clubName}</div>}
              </td>
              <td className={td}>
                <div className="text-heading">{row.packageTitle}</div>
                <div className="text-xs text-slate">{row.categoryTitle}</div>
                Monthly Price : <b> {formatRupiah(row.monthlyPrice)}</b>
              </td>
              <td className={`${td} whitespace-nowrap text-heading`}>
                Start Date : {row.startDate ? formatDate(row.startDate) : "—"} <br />
                Next Billing : {row.nextBilling ? formatDate(row.nextBilling) : "None"}
              </td>
              <td className={`${td} text-heading tabular-nums`}>{row.cyclesUsed || "—"}</td>
              <td
                className={`${td} text-center tabular-nums ${
                  row.usedRetries > 0 ? "font-bold text-warning" : "text-heading"
                }`}
              >
                {row.usedRetries}
              </td>
              <td className={td}>
                <StatusPill label={row.status} tone={statusTone(row.status)} />
              </td>
              <td className={`${td} sticky right-0 bg-white text-right`}>
                <Link
                  href={`/subscriptions/${row.id}`}
                  prefetch={false}
                  aria-label={`View subscription of ${row.memberName}`}
                  className="inline-flex h-8 items-center rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading no-underline hover:bg-field-bg"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="m-0 border-t border-line-soft px-4 py-8 text-center text-sm text-slate">
          No subscriptions match these filters.
        </p>
      )}
    </div>
  );
}

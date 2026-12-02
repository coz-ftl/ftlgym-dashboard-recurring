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
      <table className="w-full min-w-[1200px] border-collapse text-[13px]">
        <caption className="sr-only">Subscription list</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={th}>Subscription ID</th>
            <th scope="col" className={th}>Member</th>
            <th scope="col" className={th}>Club</th>
            <th scope="col" className={th}>Package</th>
            <th scope="col" className={`${th} text-right`}>Monthly price</th>
            <th scope="col" className={th}>Start date</th>
            <th scope="col" className={th}>Next billing</th>
            <th scope="col" className={th}>Cycles used</th>
            <th scope="col" className={`${th} text-right`}>Retries</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line-soft">
              <td className={`${td} whitespace-nowrap text-slate tabular-nums`}>{row.id}</td>
              <td className={`${td} max-w-[280px]`}>
                <Link
                  href={`/subscriptions/${row.id}`}
                  prefetch={false}
                  className="text-sm font-bold text-ink no-underline hover:underline"
                >
                  {row.memberName || "—"}
                </Link>
                {row.phone && <div className="text-xs text-slate tabular-nums">{row.phone}</div>}
              </td>
              <td className={`${td} whitespace-nowrap text-heading`}>{row.clubName}</td>
              <td className={td}>
                <div className="whitespace-nowrap text-heading">{row.packageTitle}</div>
                <div className="text-xs whitespace-nowrap text-slate">{row.categoryTitle}</div>
              </td>
              <td className={`${td} text-right font-bold whitespace-nowrap tabular-nums`}>
                {formatRupiah(row.monthlyPrice)}
              </td>
              <td className={`${td} whitespace-nowrap text-heading`}>
                {row.startDate ? formatDate(row.startDate) : "—"}
              </td>
              <td className={`${td} whitespace-nowrap text-heading`}>
                {row.nextBilling ? formatDate(row.nextBilling) : "None"}
              </td>
              <td className={`${td} text-heading tabular-nums`}>{row.cyclesUsed || "—"}</td>
              <td
                className={`${td} text-right tabular-nums ${
                  row.usedRetries > 0 ? "font-bold text-warning" : "text-heading"
                }`}
              >
                {row.usedRetries}
              </td>
              <td className={td}>
                <StatusPill label={row.status} tone={statusTone(row.status)} />
              </td>
              <td className={td}>
                <Link
                  href={`/subscriptions/${row.id}`}
                  prefetch={false}
                  aria-label={`View subscription of ${row.memberName}`}
                  className="px-1 py-2 text-[13px] font-semibold text-blue-600 hover:underline"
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

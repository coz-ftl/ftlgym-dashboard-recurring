"use client";

import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatRupiah, formatShortDate } from "@/features/dashboard/format";
import { deadlineLabel, retriesLabel } from "../filters";
import { stageLabel, stageTone } from "../status";
import type { RecoveryCase } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";

type Props = {
  rows: RecoveryCase[];
  today: string;
  onRetry: (row: RecoveryCase) => void;
  onRemind: (row: RecoveryCase) => void;
  onReview: (row: RecoveryCase) => void;
};

export function RecoveryTable({ rows, today, onRetry, onRemind, onReview }: Props) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[1000px] border-collapse text-[13px]">
        <caption className="sr-only">Recovery queue</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={th}>
              Member
            </th>
            <th scope="col" className={`${th} text-right`}>
              Amount due
            </th>
            <th scope="col" className={th}>
              Failure date
            </th>
            <th scope="col" className={th}>
              Grace deadline
            </th>
            <th scope="col" className={th}>
              Retries
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const deadline = deadlineLabel(row, today);
            const subtitle =
              row.memberSubtitle ||
              [row.reason, row.club].filter(Boolean).join(" · ");
            return (
              <tr key={row.id} className="border-t border-line-soft">
                <td className={`${td} max-w-[280px]`}>
                  <Link
                    href={`/subscriptions/${row.subscriptionId}`}
                    prefetch={false}
                    className="text-sm font-bold text-ink no-underline hover:underline"
                  >
                    {row.memberName}
                  </Link>
                  {subtitle ? <div className="text-xs text-slate">{subtitle}</div> : null}
                </td>
                <td className={`${td} text-right font-bold whitespace-nowrap tabular-nums`}>
                  {row.amountDueLabel ||
                    (row.amountDue > 0 ? formatRupiah(row.amountDue) : "—")}
                </td>
                <td className={`${td} whitespace-nowrap text-heading`}>
                  {row.failedAtLabel || (row.failedAt ? formatShortDate(row.failedAt) : "—")}
                </td>
                <td
                  className={`${td} whitespace-nowrap ${
                    deadline.urgent ? "font-bold text-warning" : "text-heading"
                  }`}
                >
                  {deadline.text}
                </td>
                <td className={`${td} tabular-nums text-heading`}>{retriesLabel(row)}</td>
                <td className={td}>
                  <StatusPill
                    label={stageLabel(row.stage, row.statusLabel)}
                    tone={stageTone(row.stage, row.statusLabel)}
                  />
                </td>
                <td className={td}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.actions.view && (
                      <Link
                        href={`/subscriptions/${row.subscriptionId}`}
                        prefetch={false}
                        className="px-1 py-1.5 text-[13px] font-semibold text-blue-600 hover:underline"
                      >
                        View
                      </Link>
                    )}
                    {row.actions.retry && (
                      <button
                        type="button"
                        onClick={() => onRetry(row)}
                        className="h-8 rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg"
                      >
                        Retry
                      </button>
                    )}
                    {row.actions.remind && (
                      <button
                        type="button"
                        onClick={() => onRemind(row)}
                        className="h-8 rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg"
                      >
                        Remind
                      </button>
                    )}
                    {row.stage === "disputed" && (
                      <button
                        type="button"
                        onClick={() => onReview(row)}
                        className="h-8 rounded-lg border border-danger/40 bg-white px-2.5 text-[13px] font-semibold text-danger hover:bg-danger-bg"
                      >
                        Review issue
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="m-0 border-t border-line-soft px-4 py-8 text-center text-sm text-slate">
          No cases in this stage.
        </p>
      )}
    </div>
  );
}

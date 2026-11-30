import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDate, formatDateTime, formatRupiah } from "@/features/dashboard/format";
import { attemptLabel, methodLabel, paymentTone, periodLabel, reconciliationTone } from "../display";
import type { Transaction } from "../types";

/** Everything about one transaction: its fields on the left, payment notes on the right. */
export function TransactionDetail({ transaction: t }: { transaction: Transaction }) {
  const rows = [
    { label: "Member", value: `${t.memberName}${t.club ? ` · ${t.club}` : ""}` },
    { label: "GymMaster ID", value: t.gymmasterId },
    { label: "Subscription", value: t.subscriptionId, href: `/subscriptions/${t.subscriptionId}` },
    { label: "Package", value: t.packageTitle },
    { label: "Amount", value: formatRupiah(t.amount) },
    { label: "Payment date", value: t.paidAt ? formatDateTime(t.paidAt) : "" },
    // { label: "Method", value: methodLabel(t) },
    { label: "Gateway reference", value: t.gatewayRef },
    { label: "Attempt", value: attemptLabel(t.attempt) },
    { label: "Billing cycle", value: t.cycleDate ? formatDate(t.cycleDate) : "" },
    { label: "Period", value: periodLabel(t.cycleDate) },
  ];

  return (
    <section
      aria-label="Transaction detail"
      className="flex flex-wrap gap-6 rounded-xl border border-line bg-white px-[22px] py-5"
    >
      <div className="flex min-w-0 flex-[1_1_360px] flex-col">
        <div className="flex flex-wrap items-center gap-2 pb-2.5">
          <h2 className="m-0 text-base font-bold tabular-nums">{t.id}</h2>
          <StatusPill label={t.status} tone={paymentTone(t.status)} />
          {t.reconciliation && (
            <StatusPill label={t.reconciliation} tone={reconciliationTone(t.reconciliation)} />
          )}
        </div>
        <dl className="m-0 flex flex-col">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3 border-t border-line-soft py-2 text-[13px]">
              <dt className="shrink-0 text-slate">{row.label}</dt>
              <dd className="m-0 min-w-0 text-right font-semibold [overflow-wrap:anywhere] tabular-nums">
                {"href" in row && row.href && row.value ? (
                  <Link href={row.href} className="text-blue-600 no-underline hover:underline">
                    {row.value}
                  </Link>
                ) : (
                  row.value || "—"
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-3">
        <h3 className="m-0 text-[13px] font-bold">Payment notes</h3>
        {t.failureReason ? (
          <p className="m-0 rounded-[10px] bg-danger-bg px-3 py-2.5 text-[13px] leading-5 text-danger">
            {t.failureReason}
          </p>
        ) : (
          <p className="m-0 text-[13px] leading-5 text-slate">
            {t.status.trim().toLowerCase() === "paid"
              ? `Payment recorded as ${t.status}${t.reconciliation ? ` · reconciliation ${t.reconciliation}` : ""}.`
              : "No failure reason was recorded for this payment."}
          </p>
        )}
        {t.cycleDate && (
          <p className="m-0 text-[13px] leading-5 text-slate">
            Covers the billing cycle of {formatDate(t.cycleDate)} ({periodLabel(t.cycleDate)}).
          </p>
        )}
      </div>
    </section>
  );
}

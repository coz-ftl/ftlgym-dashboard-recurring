import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime, formatRupiah } from "@/features/dashboard/format";
import { eventDot, methodLabel, paymentTone, reconciliationTone } from "../display";
import type { Transaction } from "../types";

/** Everything about one transaction: its fields on the left, gateway and system events on the right. */
export function TransactionDetail({ transaction: t }: { transaction: Transaction }) {
  const rows = [
    { label: "Member", value: `${t.memberName} · ${t.club}` },
    { label: "Subscription", value: t.subscriptionId },
    { label: "Amount", value: formatRupiah(t.amount) },
    { label: "Payment date", value: formatDateTime(t.paidAt) },
    { label: "Method", value: methodLabel(t) },
    { label: "Gateway reference", value: t.gatewayRef },
    { label: "Type", value: t.kind },
    { label: "Period", value: t.period },
  ];

  return (
    <section
      aria-label="Transaction detail"
      className="flex flex-wrap gap-6 rounded-xl border border-line bg-white px-[22px] py-5"
    >
      <div className="flex min-w-0 flex-[1_1_360px] flex-col">
        <div className="flex flex-wrap items-center gap-2 pb-2.5">
          <h2 className="m-0 text-base font-bold tabular-nums">{t.id}</h2>
          <StatusPill label={t.status} tone={paymentTone[t.status]} />
          <StatusPill label={t.reconciliation} tone={reconciliationTone[t.reconciliation]} />
        </div>
        <dl className="m-0 flex flex-col">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3 border-t border-line-soft py-2 text-[13px]">
              <dt className="shrink-0 text-slate">{row.label}</dt>
              <dd className="m-0 min-w-0 text-right font-semibold [overflow-wrap:anywhere] tabular-nums">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-1.5">
        <h3 className="m-0 text-[13px] font-bold">Gateway &amp; system events</h3>
        <ol className="m-0 flex list-none flex-col p-0">
          {t.events.map((event, index) => (
            <li key={`${event.title}-${index}`} className="grid grid-cols-[12px_minmax(0,1fr)] gap-2.5 py-1.5">
              <span aria-hidden="true" className={`mt-1.5 size-2 rounded-full ${eventDot[event.tone]}`} />
              <div className="flex flex-col">
                <span className="text-[13px] font-semibold [overflow-wrap:anywhere]">{event.title}</span>
                <span className="text-xs text-slate">{event.at ? formatDateTime(event.at) : "—"}</span>
              </div>
            </li>
          ))}
        </ol>
        {t.note && (
          <p className="m-0 rounded-[10px] bg-warning-bg px-3 py-2.5 text-[13px] leading-5 text-warning">{t.note}</p>
        )}
      </div>
    </section>
  );
}

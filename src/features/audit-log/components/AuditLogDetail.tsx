import { formatDateTime } from "@/features/dashboard/format";
import { auditActionTitle, auditSubject, buildAuditCompareRows } from "../display";
import type { AuditLogEntry } from "../types";

type Props = {
  entry: AuditLogEntry;
};

/** Detail panel under the list: meta + old/new field compare. */
export function AuditLogDetail({ entry }: Props) {
  const compareRows = buildAuditCompareRows(entry);

  return (
    <section
      aria-label="Audit log detail"
      className="flex flex-col gap-5 rounded-xl border border-line bg-white px-[22px] py-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">
            {auditActionTitle(entry)}
          </span>
          <h2 className="m-0 text-lg font-bold">{auditSubject(entry)}</h2>
          <p className="m-0 text-[13px] text-slate tabular-nums">ID {entry.id}</p>
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-0.5">
          <dt className="text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">When</dt>
          <dd className="m-0 text-sm font-semibold text-heading tabular-nums">
            {entry.createdAt ? formatDateTime(entry.createdAt) : "—"}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">Actor</dt>
          <dd className="m-0 text-sm font-semibold text-heading">{entry.createdBy}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">Module</dt>
          <dd className="m-0 text-sm font-semibold text-heading">{entry.moduleName}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">Key</dt>
          <dd className="m-0 text-sm font-semibold text-heading tabular-nums">
            {entry.dataKey || "—"}
          </dd>
        </div>
        {entry.approvalId ? (
          <div className="flex flex-col gap-0.5">
            <dt className="text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">
              Approval ID
            </dt>
            <dd className="m-0 text-sm font-semibold text-heading tabular-nums">
              {entry.approvalId}
            </dd>
          </div>
        ) : null}
        {entry.tableName ? (
          <div className="flex flex-col gap-0.5">
            <dt className="text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">
              Table
            </dt>
            <dd className="m-0 text-sm font-semibold text-heading tabular-nums">{entry.tableName}</dd>
          </div>
        ) : null}
      </dl>

      <div className="rounded-[10px] border border-line bg-field-bg px-4 py-3">
        <p className="m-0 text-[11px] font-semibold tracking-[0.04em] text-slate uppercase">Note</p>
        <p className="mt-1 mb-0 text-sm text-heading">{entry.note || "—"}</p>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
            <caption className="sr-only">Field changes</caption>
            <thead>
              <tr className="bg-field-bg text-xs font-semibold text-slate">
                <th className="w-[28%] px-4 py-3 font-semibold">Field</th>
                <th className="w-[36%] px-4 py-3 font-semibold">Previous</th>
                <th className="w-[36%] px-4 py-3 font-semibold">New</th>
              </tr>
            </thead>
            <tbody>
              {compareRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate">
                    No field-level data recorded for this event.
                  </td>
                </tr>
              ) : (
                compareRows.map((row) => (
                  <tr
                    key={row.key}
                    className={`border-t border-line-soft ${row.changed ? "" : "opacity-70"}`}
                  >
                    <td className="px-4 py-3 font-semibold text-heading">{row.label}</td>
                    <td className="px-4 py-3 text-slate">{row.previous}</td>
                    <td className="px-4 py-3 font-semibold text-heading">{row.next}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

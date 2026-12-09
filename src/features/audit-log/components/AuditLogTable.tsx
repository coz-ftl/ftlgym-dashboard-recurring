import { formatDateTime } from "@/features/dashboard/format";
import { auditActionTitle, auditSubject } from "../display";
import type { AuditLogEntry } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";
const line = "text-[11px] leading-4 text-slate";

type Props = {
  rows: AuditLogEntry[];
  selectedId: string | null;
  emptyMessage: string;
  onSelect: (id: string) => void;
};

/** Full-width audit list — click a row or View to open details below. */
export function AuditLogTable({ rows, selectedId, emptyMessage, onSelect }: Props) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Audit log entries</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={th}>
              When
            </th>
            <th scope="col" className={th}>
              Event
            </th>
            <th scope="col" className={th}>
              Module
            </th>
            <th scope="col" className={th}>
              Actor
            </th>
            <th scope="col" className={`${th} sticky right-0 bg-field-bg text-right`}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => {
            const selected = entry.id === selectedId;
            return (
              <tr
                key={entry.id}
                className={`border-t border-line-soft ${selected ? "bg-blue-50" : ""}`}
              >
                <td className={td}>
                  <div className="font-semibold text-heading tabular-nums">
                    {entry.createdAt ? formatDateTime(entry.createdAt) : "—"}
                  </div>
                  <div className={`${line} tabular-nums`}>{entry.id}</div>
                </td>
                <td className={td}>
                  <button
                    type="button"
                    onClick={() => onSelect(entry.id)}
                    aria-current={selected ? "true" : undefined}
                    className="cursor-pointer border-0 bg-transparent p-0 text-left hover:underline"
                  >
                    <span className="block text-sm font-bold text-blue-600">
                      {auditActionTitle(entry)}
                    </span>
                  </button>
                  <div className={line}>{auditSubject(entry)}</div>
                  {entry.note ? <div className={line}>{entry.note}</div> : null}
                </td>
                <td className={td}>
                  <div className="font-semibold text-heading">{entry.moduleName}</div>
                  {entry.tableName ? (
                    <div className={`${line} tabular-nums`}>{entry.tableName}</div>
                  ) : null}
                  {entry.dataKey ? (
                    <div className={line}>
                      Key : <b className="tabular-nums">{entry.dataKey}</b>
                    </div>
                  ) : null}
                </td>
                <td className={td}>
                  <div className="font-semibold text-heading">{entry.createdBy}</div>
                </td>
                <td
                  className={`${td} sticky right-0 text-right ${selected ? "bg-blue-50" : "bg-white"}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(entry.id)}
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
          {emptyMessage}
        </p>
      )}
    </div>
  );
}

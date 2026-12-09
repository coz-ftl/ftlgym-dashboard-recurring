import { formatDateTime } from "@/features/dashboard/format";
import { approvalStatusLabel, approvalSubject, approvalTypeTitle } from "../display";
import type { ApprovalRequest, ApprovalStatus } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";
const line = "text-[11px] leading-4 text-slate";

const STATUS_CHIP: Record<ApprovalStatus, string> = {
  pending: "bg-warning-bg text-warning",
  approved: "bg-success-bg text-success",
  rejected: "bg-danger-bg text-danger",
};

function StatusChip({ status }: { status: ApprovalStatus }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${STATUS_CHIP[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {approvalStatusLabel(status)}
    </span>
  );
}

type Props = {
  rows: ApprovalRequest[];
  selectedId: string | null;
  /** Pending row ids checked for bulk approve/reject. */
  checkedIds: ReadonlySet<string>;
  emptyMessage: string;
  onSelect: (id: string) => void;
  onToggleChecked: (id: string) => void;
  onToggleAllPendingOnPage: () => void;
};

/** Full-width approvals list — click a row or View to open details below. */
export function ApprovalsTable({
  rows,
  selectedId,
  checkedIds,
  emptyMessage,
  onSelect,
  onToggleChecked,
  onToggleAllPendingOnPage,
}: Props) {
  const pendingOnPage = rows.filter((r) => r.status === "pending");
  const allPendingChecked =
    pendingOnPage.length > 0 && pendingOnPage.every((r) => checkedIds.has(r.id));
  const somePendingChecked = pendingOnPage.some((r) => checkedIds.has(r.id));

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Approval requests</caption>
        <thead className="bg-field-bg">
          <tr>
            <th scope="col" className={`${th} w-10`}>
              <input
                type="checkbox"
                aria-label="Select all pending on this page"
                checked={allPendingChecked}
                ref={(el) => {
                  if (el) el.indeterminate = somePendingChecked && !allPendingChecked;
                }}
                disabled={pendingOnPage.length === 0}
                onChange={onToggleAllPendingOnPage}
                className="size-4 accent-blue-600"
              />
            </th>
            <th scope="col" className={th}>
              Request
            </th>
            <th scope="col" className={th}>
              Module
            </th>
            <th scope="col" className={th}>
              Requester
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
          {rows.map((request) => {
            const selected = request.id === selectedId;
            const pending = request.status === "pending";
            const checked = checkedIds.has(request.id);
            return (
              <tr
                key={request.id}
                className={`border-t border-line-soft ${selected ? "bg-blue-50" : ""}`}
              >
                <td className={td}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${approvalTypeTitle(request)}`}
                    checked={checked}
                    disabled={!pending}
                    onChange={() => onToggleChecked(request.id)}
                    className="size-4 accent-blue-600 disabled:opacity-35"
                  />
                </td>
                <td className={td}>
                  <button
                    type="button"
                    onClick={() => onSelect(request.id)}
                    aria-current={selected ? "true" : undefined}
                    className="cursor-pointer border-0 bg-transparent p-0 text-left hover:underline"
                  >
                    <span className="block text-sm font-bold text-blue-600">
                      {approvalTypeTitle(request)}
                    </span>
                  </button>
                  <div className={line}>{approvalSubject(request)}</div>
                  {request.dataKey && (
                    <div className={line}>
                      Key : <b className="tabular-nums">{request.dataKey}</b>
                    </div>
                  )}
                </td>
                <td className={td}>
                  <div className="font-semibold text-heading">{request.moduleName}</div>
                  {request.tableName && (
                    <div className={`${line} tabular-nums`}>{request.tableName}</div>
                  )}
                </td>
                <td className={td}>
                  <div className="font-semibold text-heading">{request.createdBy}</div>
                  <div className={line}>
                    {request.createdAt ? formatDateTime(request.createdAt) : "—"}
                  </div>
                </td>
                <td className={td}>
                  <StatusChip status={request.status} />
                </td>
                <td
                  className={`${td} sticky right-0 text-right ${selected ? "bg-blue-50" : "bg-white"}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(request.id)}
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

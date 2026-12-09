import {
  approvalHistory,
  approvalRequesterLine,
  approvalStatusLabel,
  approvalSubject,
  approvalTypeTitle,
  buildCompareRows,
} from "../display";
import type { ApprovalRequest, ApprovalStatus } from "../types";

const HISTORY_DOT: Record<string, string> = {
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const STATUS_CHIP: Record<ApprovalStatus, string> = {
  pending: "bg-warning-bg text-warning",
  approved: "bg-success-bg text-success",
  rejected: "bg-danger-bg text-danger",
};

type Props = {
  request: ApprovalRequest;
  comment: string;
  busy?: boolean;
  onCommentChange: (value: string) => void;
  onApprove: () => void;
  onReject: () => void;
};

/** Full-width detail under the list: compare table, meta, history, decide actions. */
export function ApprovalDetail({
  request,
  comment,
  busy = false,
  onCommentChange,
  onApprove,
  onReject,
}: Props) {
  const compareRows = buildCompareRows(request);

  return (
    <section
      aria-label="Approval detail"
      className="flex flex-col gap-5 rounded-xl border border-line bg-white px-[22px] py-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">
            {approvalTypeTitle(request)}
          </span>
          <h2 className="m-0 text-lg font-bold">{approvalSubject(request)}</h2>
          <p className="m-0 text-[13px] text-slate">{approvalRequesterLine(request)}</p>
        </div>
        <span
          className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${STATUS_CHIP[request.status]}`}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {approvalStatusLabel(request.status)}
        </span>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <caption className="sr-only">Previous versus requested values</caption>
            <thead>
              <tr className="bg-field-bg text-xs font-semibold text-slate">
                <th className="w-[28%] px-4 py-3 font-semibold">Field</th>
                <th className="w-[36%] px-4 py-3 font-semibold">Previous</th>
                <th className="w-[36%] px-4 py-3 font-semibold">Requested</th>
              </tr>
            </thead>
            <tbody>
              {compareRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate">
                    No data to compare.
                  </td>
                </tr>
              ) : (
                compareRows.map((row) => (
                  <tr
                    key={row.key}
                    className={`border-t border-line-soft ${row.changed ? "bg-blue-50/60" : "bg-white"}`}
                  >
                    <td className="px-4 py-3 align-top font-semibold text-heading">{row.label}</td>
                    <td
                      className={`px-4 py-3 align-top text-slate [overflow-wrap:anywhere] ${
                        row.changed ? "-" : ""
                      }`}
                    >
                      {row.previous}
                    </td>
                    <td
                      className={`px-4 py-3 align-top [overflow-wrap:anywhere] ${
                        row.changed ? "font-semibold text-navy-900" : "text-heading"
                      }`}
                    >
                      {row.requested}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
        <div className="flex justify-between gap-4 border-t border-line-soft py-2.5 text-[13px] sm:col-span-2">
          <span className="shrink-0 text-slate">Reason</span>
          <span className="text-right font-semibold">{request.note || "—"}</span>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-bold">Approval history</span>
        {approvalHistory(request).map((item) => (
          <div
            key={`${item.title}-${item.when}`}
            className="grid grid-cols-[12px_minmax(0,1fr)] gap-2.5 py-1.5"
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2 rounded-full ${HISTORY_DOT[item.tone]}`}
            />
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold">{item.title}</span>
              <span className="text-xs text-slate">{item.when}</span>
            </div>
          </div>
        ))}
      </div>

      {request.status === "pending" && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ap-comment" className="text-[13px] font-semibold text-heading">
              Comment <span className="font-medium text-slate">(required to reject)</span>
            </label>
            <textarea
              id="ap-comment"
              rows={3}
              value={comment}
              disabled={busy}
              onChange={(e) => onCommentChange(e.target.value)}
              className="w-full resize-y rounded-lg border border-field-border bg-white px-3 py-2.5 text-sm text-ink box-border disabled:bg-neutral-bg disabled:text-neutral"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onReject}
              className="h-10 rounded-lg border border-[#F4B5AF] bg-white px-3.5 text-sm font-semibold text-danger hover:bg-danger-bg disabled:cursor-default disabled:opacity-45"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onApprove}
              className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
            >
              {busy ? "Saving…" : "Approve"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

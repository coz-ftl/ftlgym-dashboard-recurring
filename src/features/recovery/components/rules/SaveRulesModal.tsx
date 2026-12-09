"use client";

import type { ReactNode } from "react";

export type RuleChange = {
  label: string;
  from: string;
  to: string;
  needsApproval: boolean;
};

type Props = {
  changes: RuleChange[];
  reason: string;
  onReasonChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  /** Disable confirm while a submit is in flight. */
  busy?: boolean;
  /** Dialog heading. Defaults to the Recovery Rules wording. */
  title?: string;
  /** Line under the change list. */
  note?: string;
  /** Warning shown when a change needs approval. */
  approvalNote?: ReactNode;
  /** Prefix for element ids, so two dialogs never share ids. */
  idPrefix?: string;
};

/** Confirm dialog before saving rule edits (Recovery Rules, Billing Rules, Payment Methods). */
export function SaveRulesModal({
  changes,
  reason,
  onReasonChange,
  onCancel,
  onConfirm,
  busy = false,
  title = "Save recovery rule changes?",
  note = "Applies to payments that fail after saving. Members already in a grace period keep their current deadline and retry plan.",
  approvalNote = (
    <>
      Changes go to <strong>Approvals</strong>. Current rules stay active until approved.
    </>
  ),
  idPrefix = "recovery-rules",
}: Props) {
  const needsApproval = changes.some((c) => c.needsApproval);
  const canConfirm = reason.trim().length > 0 && !busy;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[rgba(16,24,40,0.45)] px-4 py-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idPrefix}-save-title`}
        className="flex max-h-[min(90vh,720px)] w-full max-w-[520px] flex-col overflow-hidden rounded-[14px] bg-white shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div className="shrink-0 px-6 pt-6 pb-2">
          <h2 id={`${idPrefix}-save-title`} className="m-0 text-lg leading-[26px] font-bold">
            {title}
          </h2>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-2">
          <div className="overflow-hidden rounded-[10px] border border-line">
            {changes.map((change) => (
              <div
                key={change.label}
                className="flex flex-wrap justify-between gap-x-3 gap-y-1.5 border-b border-line-soft px-3.5 py-2.5 text-[13px] leading-5 last:border-b-0"
              >
                <span className="font-semibold">{change.label}</span>
                <span>
                  <span className="text-slate line-through">{change.from}</span>
                  {" → "}
                  <strong>{change.to}</strong>
                </span>
              </div>
            ))}
          </div>

          <p className="m-0 text-[13px] leading-5 text-heading">{note}</p>

          {needsApproval && (
            <div className="rounded-[10px] bg-warning-bg px-3 py-3 text-[13px] leading-5 text-warning">
              {approvalNote}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-reason`} className="text-[13px] font-semibold text-heading">
              Reason for change <span className="font-medium text-slate">(required)</span>
            </label>
            <textarea
              id={`${idPrefix}-reason`}
              rows={3}
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              className="w-full resize-y rounded-lg border border-field-border px-3 py-2.5 text-sm text-ink"
            />
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-line-soft px-6 py-4">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => void onConfirm()}
            className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
          >
            {busy
              ? "Submitting…"
              : needsApproval
                ? "Submit for approval"
                : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

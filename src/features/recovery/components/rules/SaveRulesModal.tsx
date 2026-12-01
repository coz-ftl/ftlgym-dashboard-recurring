"use client";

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
  onConfirm: () => void;
};

/** Confirm dialog before saving recovery rule edits. */
export function SaveRulesModal({ changes, reason, onReasonChange, onCancel, onConfirm }: Props) {
  const needsApproval = changes.some((c) => c.needsApproval);
  const canConfirm = reason.trim().length > 0;

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-[140px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recovery-rules-save-title"
        className="flex w-full max-w-[520px] flex-col gap-4 rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <h2 id="recovery-rules-save-title" className="m-0 text-lg leading-[26px] font-bold">
          Save recovery rule changes?
        </h2>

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

        <p className="m-0 text-[13px] leading-5 text-heading">
          Applies to payments that fail after saving. Members already in a grace period keep their
          current deadline and retry plan.
        </p>

        {needsApproval && (
          <div className="rounded-[10px] bg-warning-bg px-3 py-3 text-[13px] leading-5 text-warning">
            Grace and suspension changes need <strong>Director approval</strong>. Current rules stay
            active until approved.
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="recovery-rules-reason" className="text-[13px] font-semibold text-heading">
            Reason for change <span className="font-medium text-slate">(required)</span>
          </label>
          <textarea
            id="recovery-rules-reason"
            rows={3}
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            className="w-full resize-y rounded-lg border border-field-border px-3 py-2.5 text-sm text-ink"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={onConfirm}
            className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
          >
            {needsApproval ? "Submit for approval" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

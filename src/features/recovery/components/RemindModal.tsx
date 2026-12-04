"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { type ReminderResult, TEST_EMAIL } from "../paymentLink";
import { sendPaymentReminder } from "../paymentLinkAction";
import type { RecoveryCase } from "../types";

const buttonBase = "h-10 rounded-lg px-3.5 text-sm font-semibold";
const secondaryButton = `${buttonBase} border border-field-border bg-white text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45`;
const primaryButton = `${buttonBase} border-0 bg-blue-600 text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45`;

type Phase = { kind: "confirm" } | { kind: "sending" } | { kind: "done"; result: ReminderResult };

type Props = {
  row: RecoveryCase;
  onClose: () => void;
  /** Called once the reminder email has been sent. */
  onSent: () => void;
};

/**
 * Remind popup: confirm, then email the member a payment reminder. No payment link is created.
 */
export function RemindModal({ row, onClose, onSent }: Props) {
  // Suspended cases get the suspension email instead of the "payment is due" reminder.
  const suspended = row.stage === "suspended";
  const [phase, setPhase] = useState<Phase>({ kind: "confirm" });
  const sending = phase.kind === "sending";
  const closeRef = useRef<HTMLButtonElement>(null);

  // Do not close while the request is running, so the result is never lost.
  const close = useCallback(() => {
    if (!sending) onClose();
  }, [sending, onClose]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  async function send() {
    setPhase({ kind: "sending" });
    const result = await sendPaymentReminder({
      suspended,
      memberName: row.memberName,
      reference: row.cycle_id || row.id,
    });
    setPhase({ kind: "done", result });
    if (result.ok) onSent();
  }

  const amount = row.amountDueLabel || (row.amountDue > 0 ? formatRupiah(row.amountDue) : "");

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-[10vh]"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="remind-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-[520px] flex-col gap-4 overflow-auto rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div>
          <h2 id="remind-title" className="m-0 text-lg leading-[26px] font-bold">
            {suspended ? "Send suspension notice" : "Send payment reminder"}
          </h2>
          <p className="m-0 text-[13px] leading-5 text-slate">
            <span className="font-semibold text-heading">{row.memberName}</span>
            {row.club ? ` · ${row.club}` : ""}
            {amount ? ` · ${amount} due` : ""}
          </p>
        </div>

        {phase.kind === "confirm" && (
          <>
            <p className="m-0 text-[13px] leading-5 text-heading">
              {suspended
                ? "This case is suspended, so this emails the member that their recurring payment is suspended."
                : "This emails the member a reminder that their recurring payment is due."}
            </p>
            <p className="m-0 rounded-[10px] bg-warning-bg px-3 py-2.5 text-[13px] leading-5 text-warning">
              Test mode: the email goes to <strong>{TEST_EMAIL}</strong>, not to the member.
            </p>
            <div className="flex justify-end gap-2">
              <button ref={closeRef} type="button" onClick={close} className={secondaryButton}>
                Cancel
              </button>
              <button type="button" onClick={send} className={primaryButton}>
                {suspended ? "Send suspension notice" : "Send reminder"}
              </button>
            </div>
          </>
        )}

        {phase.kind === "sending" && (
          <p role="status" className="m-0 py-4 text-center text-sm text-slate">
            {suspended ? "Sending the suspension notice…" : "Sending the reminder…"}
          </p>
        )}

        {phase.kind === "done" && phase.result.ok && (
          <>
            <div role="status" className="rounded-[10px] bg-success-bg px-3.5 py-3 text-[13px] leading-5 text-success">
              <strong>
                {suspended ? "Suspension notice" : "Reminder"} emailed to {phase.result.email}.
              </strong>
            </div>
            <div className="flex justify-end">
              <button ref={closeRef} type="button" onClick={close} className={primaryButton}>
                Done
              </button>
            </div>
          </>
        )}

        {phase.kind === "done" && !phase.result.ok && (
          <>
            <div role="alert" className="flex flex-col gap-1 rounded-[10px] bg-danger-bg px-3.5 py-3 text-[13px] leading-5 text-danger">
              <strong>{suspended ? "The suspension notice was not sent." : "The reminder was not sent."}</strong>
              <span>{phase.result.message}</span>
              {phase.result.hint && <span>{phase.result.hint}</span>}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPhase({ kind: "confirm" })} className={secondaryButton}>
                Try again
              </button>
              <button ref={closeRef} type="button" onClick={close} className={primaryButton}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { type PaymentLinkResult, type PaymentLinkStep, TEST_EMAIL, TEST_GYMMASTER_ID } from "../paymentLink";
import { sendRetryPaymentLink } from "../paymentLinkAction";
import type { RecoveryCase } from "../types";

export const stepLabel: Record<PaymentLinkStep, string> = {
  input: "Missing member id",
  login: "Could not log in to GymMaster",
  balance: "Could not read the outstanding balance",
  nothing: "Nothing to pay",
  payment: "Could not create the payment link",
  email: "The payment link was created, but the email was not sent",
};

const buttonBase = "h-10 rounded-lg px-3.5 text-sm font-semibold";
const secondaryButton = `${buttonBase} border border-field-border bg-white text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45`;
const primaryButton = `${buttonBase} border-0 bg-blue-600 text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45`;

type Phase = { kind: "confirm" } | { kind: "sending" } | { kind: "done"; result: PaymentLinkResult };

type Props = {
  row: RecoveryCase;
  onClose: () => void;
  /** Called once the link has been created and emailed. */
  onSent: () => void;
};

/** The payment link and a button to copy it, for when staff need to pass it on by hand. */
function LinkBox({ url, transactionRef }: { url: string; transactionRef: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the link is still shown for selecting by hand.
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-white px-3.5 py-3 text-[13px] text-ink">
      <div>
        <span className="text-slate">Transaction ref </span>
        <span className="font-mono text-xs">{transactionRef}</span>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-xs break-all text-blue-600 hover:underline"
      >
        {url}
      </a>
      <button type="button" onClick={copy} className={`${secondaryButton} h-8 w-fit px-2.5 text-[13px]`}>
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

/**
 * Retry popup: confirm, then create a GymMaster payment link for everything the member owes
 * and email it. Shows what happened, including the link when only the email failed.
 */
export function RetryPaymentModal({ row, onClose, onSent }: Props) {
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
    const result = await sendRetryPaymentLink({
      gymmasterId: row.gymmasterId,
      memberName: row.memberName,
      reference: row.cycle_id || row.id,
      cycleId: row.cycle_id,
      amountDue: String(row.amountDue),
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
        aria-labelledby="retry-payment-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-[520px] flex-col gap-4 overflow-auto rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div>
          <h2 id="retry-payment-title" className="m-0 text-lg leading-[26px] font-bold">
            Send payment link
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
              This creates one payment link for <strong>all outstanding items</strong> on the member&apos;s
              GymMaster account and emails it. The member is not charged until they open the link and pay.
            </p>
            <p className="m-0 rounded-[10px] bg-warning-bg px-3 py-2.5 text-[13px] leading-5 text-warning">
              Test mode: the link is created for GymMaster member <strong>{TEST_GYMMASTER_ID}</strong> (not
              this member) and emailed to <strong>{TEST_EMAIL}</strong>.
            </p>
            <div className="flex justify-end gap-2">
              <button ref={closeRef} type="button" onClick={close} className={secondaryButton}>
                Cancel
              </button>
              <button type="button" onClick={send} className={primaryButton}>
                Send payment link
              </button>
            </div>
          </>
        )}

        {phase.kind === "sending" && (
          <p role="status" className="m-0 py-4 text-center text-sm text-slate">
            Creating the payment link and sending the email…
          </p>
        )}

        {phase.kind === "done" && phase.result.ok && (
          <>
            <div role="status" className="rounded-[10px] bg-success-bg px-3.5 py-3 text-[13px] leading-5 text-success">
              <strong>Payment link emailed to {phase.result.email}.</strong>
              <br />
              Pays {phase.result.itemCount} outstanding {phase.result.itemCount === 1 ? "item" : "items"}
              {phase.result.owing ? ` · ${phase.result.owing}` : ""}.
            </div>
            {phase.result.recordError && (
              <p role="alert" className="m-0 rounded-[10px] bg-warning-bg px-3.5 py-3 text-[13px] leading-5 text-warning">
                <strong>The retry was not recorded.</strong> {phase.result.recordError} The email was sent, so do
                not send it again.
              </p>
            )}
            <LinkBox url={phase.result.paymentUrl} transactionRef={phase.result.transactionRef} />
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
              <strong>{stepLabel[phase.result.step]}.</strong>
              <span>{phase.result.message}</span>
              {phase.result.hint && <span>{phase.result.hint}</span>}
            </div>
            {phase.result.paymentUrl && phase.result.transactionRef && (
              <>
                <p className="m-0 text-[13px] leading-5 text-heading">
                  Send this link to the member by hand. Do not press Try again, as that creates a new link.
                </p>
                <LinkBox url={phase.result.paymentUrl} transactionRef={phase.result.transactionRef} />
              </>
            )}
            <div className="flex justify-end gap-2">
              {!phase.result.paymentUrl && phase.result.step !== "nothing" && (
                <button type="button" onClick={() => setPhase({ kind: "confirm" })} className={secondaryButton}>
                  Try again
                </button>
              )}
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

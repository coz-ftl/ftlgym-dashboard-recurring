"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TEST_EMAIL, TEST_GYMMASTER_ID } from "../paymentLink";
import { sendPaymentReminder, sendRetryPaymentLink } from "../paymentLinkAction";
import type { RecoveryCase } from "../types";
import { stepLabel } from "./RetryPaymentModal";

export type BulkKind = "retry" | "remind";

type RowState =
  | { status: "waiting" }
  | { status: "sending" }
  | { status: "ok"; warning?: string }
  | { status: "failed"; message: string };

type Outcome = { ok: true; warning?: string } | { ok: false; message: string };

const buttonBase = "h-10 rounded-lg px-3.5 text-sm font-semibold";
const secondaryButton = `${buttonBase} border border-field-border bg-white text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45`;
const primaryButton = `${buttonBase} border-0 bg-blue-600 text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45`;

/** What the member gets from Remind: suspended cases get the suspension notice. */
function remindLabel(row: RecoveryCase): string {
  return row.stage === "suspended" ? "Suspension notice" : "Reminder";
}

/** Do the action for one case. Never throws, so one failure cannot stop the others. */
async function sendOne(kind: BulkKind, row: RecoveryCase): Promise<Outcome> {
  try {
    if (kind === "retry") {
      const result = await sendRetryPaymentLink({
        gymmasterId: row.gymmasterId,
        memberName: row.memberName,
        reference: row.cycle_id || row.id,
        cycleId: row.cycle_id,
        amountDue: String(row.amountDue),
      });
      if (result.ok) {
        return result.recordError
          ? { ok: true, warning: `Emailed, but the retry was not recorded: ${result.recordError}` }
          : { ok: true };
      }
      return { ok: false, message: `${stepLabel[result.step]}. ${result.message}` };
    }

    const result = await sendPaymentReminder({
      suspended: row.stage === "suspended",
      memberName: row.memberName,
      reference: row.cycle_id || row.id,
    });
    return result.ok ? { ok: true } : { ok: false, message: result.message };
  } catch {
    return { ok: false, message: "The request failed. Check the connection and try again." };
  }
}

type Props = {
  kind: BulkKind;
  /** The cases to act on, fixed when the popup opens (a page refresh while sending must not change them). */
  rows: RecoveryCase[];
  /** Selected cases that cannot take this action, shown as a note. */
  skipped: number;
  onClose: () => void;
  /** Called once when sending ends, with the ids that went through. */
  onFinished: (doneIds: string[]) => void;
};

/**
 * Bulk Retry / Remind popup: confirm the list, then go through it one case at a time (one at a
 * time so GymMaster and the email service are not flooded), showing the result for each case.
 * A failed case never stops the rest. "Stop" ends the run after the case being sent.
 */
export function BulkActionModal({ kind, rows, skipped, onClose, onFinished }: Props) {
  const [phase, setPhase] = useState<"confirm" | "running" | "done">("confirm");
  const [states, setStates] = useState<Record<string, RowState>>({});
  const [stopping, setStopping] = useState(false);
  const stopRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const running = phase === "running";

  // Do not close while sending, so results are never lost.
  const close = useCallback(() => {
    if (!running) onClose();
  }, [running, onClose]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  async function run() {
    stopRef.current = false;
    setPhase("running");
    const doneIds: string[] = [];
    for (const row of rows) {
      if (stopRef.current) break;
      setStates((prev) => ({ ...prev, [row.id]: { status: "sending" } }));
      const outcome = await sendOne(kind, row);
      setStates((prev) => ({
        ...prev,
        [row.id]: outcome.ok ? { status: "ok", warning: outcome.warning } : { status: "failed", message: outcome.message },
      }));
      if (outcome.ok) doneIds.push(row.id);
    }
    setPhase("done");
    onFinished(doneIds);
  }

  const stateOf = (row: RecoveryCase): RowState => states[row.id] ?? { status: "waiting" };
  const okCount = rows.filter((row) => stateOf(row).status === "ok").length;
  const failedCount = rows.filter((row) => stateOf(row).status === "failed").length;
  const notSentCount = rows.length - okCount - failedCount;
  const processed = okCount + failedCount;

  const title = kind === "retry" ? "Send payment links" : "Send reminders";
  const noun = kind === "retry" ? "payment link" : "email";
  const suspendedCount = kind === "remind" ? rows.filter((row) => row.stage === "suspended").length : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-[8vh]"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-action-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[84vh] w-full max-w-[600px] flex-col gap-4 overflow-auto rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div>
          <h2 id="bulk-action-title" className="m-0 text-lg leading-[26px] font-bold">
            {title}
          </h2>
          <p className="m-0 text-[13px] leading-5 text-slate">
            {rows.length} {rows.length === 1 ? "member" : "members"}
            {skipped > 0 ? ` · ${skipped} selected ${skipped === 1 ? "case is" : "cases are"} skipped (no ${kind} available)` : ""}
          </p>
        </div>

        {phase === "confirm" && (
          <>
            <p className="m-0 text-[13px] leading-5 text-heading">
              {kind === "retry" ? (
                <>
                  This creates one payment link per member for <strong>all outstanding items</strong> and emails
                  it, then records the retry. Members are not charged until they open the link and pay.
                </>
              ) : (
                <>
                  This emails each member a payment reminder.
                  {suspendedCount > 0 && (
                    <>
                      {" "}
                      <strong>{suspendedCount}</strong> suspended {suspendedCount === 1 ? "case gets" : "cases get"}{" "}
                      the suspension notice instead.
                    </>
                  )}
                </>
              )}
            </p>
            <p className="m-0 rounded-[10px] bg-warning-bg px-3 py-2.5 text-[13px] leading-5 text-warning">
              {kind === "retry" ? (
                <>
                  Test mode: every link is created for GymMaster member <strong>{TEST_GYMMASTER_ID}</strong> and
                  every email goes to <strong>{TEST_EMAIL}</strong>, so you will get {rows.length}{" "}
                  {rows.length === 1 ? "email" : "emails"}.
                </>
              ) : (
                <>
                  Test mode: every email goes to <strong>{TEST_EMAIL}</strong>, so you will get {rows.length}{" "}
                  {rows.length === 1 ? "email" : "emails"}.
                </>
              )}
            </p>
          </>
        )}

        {phase !== "confirm" && (
          <div role="status" aria-live="polite" className="text-[13px] leading-5 text-heading">
            {phase === "running" && (
              <>
                Sending {processed + 1 > rows.length ? rows.length : processed + 1} of {rows.length}…
                {stopping ? " Stopping after this one." : ""}
              </>
            )}
            {phase === "done" && (
              <strong>
                {okCount} of {rows.length} {noun}
                {rows.length === 1 ? "" : "s"} sent
                {failedCount > 0 ? ` · ${failedCount} failed` : ""}
                {notSentCount > 0 ? ` · ${notSentCount} not sent (stopped)` : ""}
              </strong>
            )}
          </div>
        )}

        <ul className="m-0 max-h-[40vh] list-none overflow-auto rounded-[10px] border border-line p-0">
          {rows.map((row) => {
            const state = stateOf(row);
            return (
              <li
                key={row.id}
                className="flex flex-col gap-0.5 border-t border-line-soft px-3.5 py-2.5 text-[13px] first:border-t-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold text-ink">{row.memberName}</span>
                  <span className="shrink-0 text-xs whitespace-nowrap">
                    {state.status === "waiting" &&
                      (phase === "done" ? (
                        <span className="text-slate">Not sent</span>
                      ) : (
                        <span className="text-slate">
                          {kind === "remind" ? remindLabel(row) : (row.amountDueLabel ?? "")}
                        </span>
                      ))}
                    {state.status === "sending" && <span className="text-blue-600">Sending…</span>}
                    {state.status === "ok" && <span className="font-semibold text-success">Sent</span>}
                    {state.status === "failed" && <span className="font-semibold text-danger">Failed</span>}
                  </span>
                </div>
                {state.status === "failed" && <span className="text-xs leading-4 text-danger">{state.message}</span>}
                {state.status === "ok" && state.warning && (
                  <span className="text-xs leading-4 text-warning">{state.warning}</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex justify-end gap-2">
          {phase === "confirm" && (
            <>
              <button ref={closeRef} type="button" onClick={close} className={secondaryButton}>
                Cancel
              </button>
              <button type="button" onClick={run} className={primaryButton}>
                {kind === "retry"
                  ? `Send ${rows.length} payment ${rows.length === 1 ? "link" : "links"}`
                  : `Send ${rows.length} ${rows.length === 1 ? "reminder" : "reminders"}`}
              </button>
            </>
          )}
          {running && (
            <button
              type="button"
              disabled={stopping}
              onClick={() => {
                stopRef.current = true;
                setStopping(true);
              }}
              className={secondaryButton}
            >
              {stopping ? "Stopping…" : "Stop"}
            </button>
          )}
          {phase === "done" && (
            <button ref={closeRef} type="button" onClick={close} className={primaryButton}>
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

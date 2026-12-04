"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime } from "@/features/dashboard/format";
import { checkRetryPayment } from "../paymentLinkAction";
import { type RetriesResult, retryStatus } from "../retries";
import { loadRetries } from "../retriesAction";
import type { RecoveryCase } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";

type Props = {
  row: RecoveryCase;
  onClose: () => void;
  /** Called after a payment is confirmed, so the Recovery page reloads like it does after Retry. */
  onPaid: () => void;
};

type CheckState = { checking?: boolean; text?: string; tone?: "ok" | "warn" | "bad" };

/**
 * Check payment popup. Separate from Retry: it does not create a link or send an email.
 * It asks GymMaster about each attempt that already has a transaction reference, and records
 * the retry as paid when GymMaster says the payment succeeded.
 */
export function CheckPaymentModal({ row, onClose, onPaid }: Props) {
  const [result, setResult] = useState<RetriesResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [checks, setChecks] = useState<Record<string, CheckState>>({});
  const checking = Object.values(checks).some((state) => state.checking);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    if (!checking) onClose();
  }, [checking, onClose]);

  useEffect(() => {
    let cancelled = false;
    void loadRetries(row.cycle_id).then((res) => {
      if (!cancelled) setResult(res);
    });
    return () => {
      cancelled = true;
    };
  }, [row.cycle_id, reloadKey]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  async function checkOne(attemptId: string, transactionRef: string) {
    setChecks((prev) => ({ ...prev, [attemptId]: { checking: true } }));
    const checked = await checkRetryPayment({
      gymmasterId: row.gymmasterId,
      cycleId: row.cycle_id,
      transactionRef,
    });
    if (!checked.ok) {
      setChecks((prev) => ({ ...prev, [attemptId]: { text: checked.message, tone: "bad" } }));
      return;
    }
    if (!checked.paid) {
      setChecks((prev) => ({
        ...prev,
        [attemptId]: { text: `Not paid yet (${checked.result})`, tone: "warn" },
      }));
      return;
    }
    setChecks((prev) => ({ ...prev, [attemptId]: { text: "Paid, and recorded.", tone: "ok" } }));
    setResult(null);
    setReloadKey((n) => n + 1);
    onPaid();
  }

  const attempts = result?.ok ? result.attempts.filter((attempt) => attempt.reference) : [];

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-[10vh]"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="check-payment-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-[720px] flex-col gap-4 rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="check-payment-title" className="m-0 text-lg leading-[26px] font-bold">
              Check payment
            </h2>
            <p className="m-0 truncate text-[13px] leading-5 text-slate">
              <span className="font-semibold text-heading">{row.memberName}</span>
              {row.club ? ` · ${row.club}` : ""}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            disabled={checking}
            aria-label="Close"
            className="h-8 shrink-0 rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
          >
            Close
          </button>
        </div>

        <p className="m-0 text-[13px] leading-5 text-heading">
          Asks GymMaster whether a payment link has been paid. Nothing is emailed and no new link is created.
          A paid one is recorded on the cycle.
        </p>

        <div className="overflow-auto rounded-[10px] border border-line">
          {result === null ? (
            <p role="status" className="m-0 px-4 py-8 text-center text-sm text-slate">
              Loading payment links…
            </p>
          ) : !result.ok ? (
            <div role="alert" className="bg-danger-bg px-4 py-4 text-[13px] text-danger">
              <p className="m-0 font-semibold">{result.message}</p>
              {result.hint ? <p className="m-0 mt-1">{result.hint}</p> : null}
            </div>
          ) : attempts.length === 0 ? (
            <p className="m-0 px-4 py-8 text-center text-sm text-slate">
              No payment link has been created for this case yet.
            </p>
          ) : (
            <table className="w-full min-w-[520px] border-collapse text-[13px]">
              <caption className="sr-only">Payment links to check</caption>
              <thead className="bg-field-bg">
                <tr>
                  <th scope="col" className={th}>
                    Attempt
                  </th>
                  <th scope="col" className={th}>
                    Date
                  </th>
                  <th scope="col" className={th}>
                    Reference
                  </th>
                  <th scope="col" className={th}>
                    Status
                  </th>
                  <th scope="col" className={th}>
                    Check
                  </th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((attempt) => {
                  const status = retryStatus(attempt);
                  const check = checks[attempt.id];
                  const alreadyPaid = attempt.status === 1;
                  return (
                    <tr key={attempt.id} className="border-t border-line-soft">
                      <td className={`${td} font-bold tabular-nums`}>#{attempt.attempt}</td>
                      <td className={`${td} whitespace-nowrap text-heading`}>
                        {attempt.dateRetry ? formatDateTime(attempt.dateRetry) : "—"}
                      </td>
                      <td className={`${td} font-mono text-xs text-heading`}>{attempt.reference}</td>
                      <td className={td}>
                        <StatusPill label={status.label} tone={status.tone} />
                      </td>
                      <td className={td}>
                        {alreadyPaid ? (
                          <span className="text-xs font-semibold text-success">Paid</span>
                        ) : (
                          <div className="flex flex-col items-start gap-1">
                            <button
                              type="button"
                              disabled={check?.checking}
                              onClick={() => checkOne(attempt.id, attempt.reference)}
                              className="h-8 rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
                            >
                              {check?.checking ? "Checking…" : "Check"}
                            </button>
                            {check?.text && (
                              <span
                                className={`text-xs leading-4 ${
                                  check.tone === "ok"
                                    ? "text-success"
                                    : check.tone === "bad"
                                      ? "text-danger"
                                      : "text-warning"
                                }`}
                              >
                                {check.text}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

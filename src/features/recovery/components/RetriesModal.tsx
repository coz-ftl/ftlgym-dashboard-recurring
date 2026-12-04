"use client";

import { useEffect, useRef, useState } from "react";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime } from "@/features/dashboard/format";
import { retriesLabel } from "../filters";
import { type RetriesResult, retryStatus } from "../retries";
import { loadRetries } from "../retriesAction";
import type { RecoveryCase } from "../types";

const th = "px-4 py-2.5 text-left text-xs font-semibold text-slate whitespace-nowrap";
const td = "px-4 py-3 align-middle";

type Props = {
  row: RecoveryCase;
  onClose: () => void;
};

/** Popup with the retry attempts of one failed billing cycle. Loads them when it opens. */
export function RetriesModal({ row, onClose }: Props) {
  // `null` while loading.
  const [result, setResult] = useState<RetriesResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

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
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function tryAgain() {
    setResult(null);
    setReloadKey((n) => n + 1);
  }

  const subtitle = [row.club, `${retriesLabel(row)} retries used`].filter(Boolean).join(" · ");

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-[10vh]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="retries-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-[760px] flex-col gap-4 rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="retries-modal-title" className="m-0 text-lg leading-[26px] font-bold">
              Retry attempts
            </h2>
            <p className="m-0 truncate text-[13px] leading-5 text-slate">
              <span className="font-semibold text-heading">{row.memberName}</span>
              {subtitle ? ` · ${subtitle}` : ""}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 shrink-0 rounded-lg border border-field-border bg-white px-2.5 text-[13px] font-semibold text-heading hover:bg-field-bg"
          >
            Close
          </button>
        </div>

        <div className="overflow-auto rounded-[10px] border border-line">
          {result === null ? (
            <p role="status" className="m-0 px-4 py-8 text-center text-sm text-slate">
              Loading retry attempts…
            </p>
          ) : !result.ok ? (
            <div role="alert" className="flex flex-col gap-2 bg-danger-bg px-4 py-4 text-[13px] text-danger">
              <p className="m-0 font-semibold">{result.message}</p>
              {result.hint ? <p className="m-0">{result.hint}</p> : null}
              <button
                type="button"
                onClick={tryAgain}
                className="h-8 w-fit rounded-lg border border-danger/40 bg-white px-2.5 text-[13px] font-semibold text-danger hover:bg-white/70"
              >
                Try again
              </button>
            </div>
          ) : result.attempts.length === 0 ? (
            <p className="m-0 px-4 py-8 text-center text-sm text-slate">
              No retry attempts recorded for this case.
            </p>
          ) : (
            <table className="w-full min-w-[560px] border-collapse text-[13px]">
              <caption className="sr-only">Retry attempts</caption>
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
                    Note
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.attempts.map((attempt) => {
                  const status = retryStatus(attempt);
                  return (
                    <tr key={attempt.id} className="border-t border-line-soft">
                      <td className={`${td} font-bold tabular-nums`}>#{attempt.attempt}</td>
                      <td className={`${td} whitespace-nowrap text-heading`}>
                        {attempt.dateRetry ? formatDateTime(attempt.dateRetry) : "—"}
                      </td>
                      <td className={`${td} font-mono text-xs text-heading`}>{attempt.reference || "—"}</td>
                      <td className={td}>
                        <StatusPill label={status.label} tone={status.tone} />
                      </td>
                      <td className={`${td} tabular-nums text-heading`}>{attempt.note || "—"}</td>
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

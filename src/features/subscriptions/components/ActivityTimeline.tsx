"use client";

import { useId, useState } from "react";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime } from "@/features/dashboard/format";
import { type RetriesResult, retryStatus } from "@/features/recovery/retries";
import { loadRetries } from "@/features/recovery/retriesAction";
import type { TimelineCycle, TimelineEvent, TimelineItem, TimelineTone } from "../timeline";

const dotClass: Record<TimelineTone, string> = {
  success: "bg-success",
  warning: "bg-gold-400",
  info: "bg-blue-600",
  neutral: "bg-slate",
};

const rowClass = "grid grid-cols-[14px_minmax(0,1fr)] gap-3 py-2";

function EventRow({ event }: { event: TimelineEvent }) {
  return (
    <li className={rowClass}>
      <span aria-hidden="true" className={`mt-[5px] size-2.5 rounded-full ${dotClass[event.tone]}`} />
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] font-bold">{event.title}</span>
        <span className="text-xs leading-4 text-slate">{event.description}</span>
        <span className="text-[11px] text-slate">{event.when}</span>
      </div>
    </li>
  );
}

/** A billing cycle: number and date, with a button that shows or hides its retries. */
function CycleRow({ cycle }: { cycle: TimelineCycle }) {
  const [open, setOpen] = useState(false);
  // `null` until the retries have been asked for.
  const [result, setResult] = useState<RetriesResult | null>(null);
  const [loading, setLoading] = useState(false);
  const panelId = useId();

  function load() {
    setLoading(true);
    void loadRetries(cycle.cycleId).then((res) => {
      setResult(res);
      setLoading(false);
    });
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    // Load once, the first time it is opened.
    if (next && result === null && !loading) load();
  }

  // The API also lists retry slots that have not run yet; only show the ones that did.
  const attempts = result?.ok ? result.attempts.filter((a) => a.dateRetry || a.reference || a.status !== null) : [];

  return (
    <li className={rowClass}>
      <span aria-hidden="true" className={`mt-[5px] size-2.5 rounded-full ${dotClass[cycle.tone]}`} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-bold">{cycle.title}</span>
          {cycle.isCurrent && (
            <span className="rounded-full bg-blue-50 px-2 text-[11px] font-semibold text-blue-600">Current</span>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls={panelId}
            className="ml-auto inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
          >
            Retries
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`transition-transform ${open ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
        <span className="text-[11px] text-slate">{cycle.when}</span>

        {open && (
          <div id={panelId} className="mt-1.5 rounded-lg border border-line-soft bg-field-bg px-3 py-2">
            {loading || result === null ? (
              <p role="status" className="m-0 text-xs text-slate">
                Loading retries…
              </p>
            ) : !result.ok ? (
              <div role="alert" className="flex flex-col items-start gap-1.5 text-xs text-danger">
                <p className="m-0 font-semibold">{result.message}</p>
                <button
                  type="button"
                  onClick={load}
                  className="h-7 rounded-md border border-danger/40 bg-white px-2 text-xs font-semibold text-danger hover:bg-danger-bg"
                >
                  Try again
                </button>
              </div>
            ) : attempts.length === 0 ? (
              <p className="m-0 text-xs text-slate">No retries for this cycle.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {attempts.map((attempt) => {
                  const status = retryStatus(attempt);
                  return (
                    <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
                      <span className="text-heading">
                        <strong>Retry {attempt.attempt}</strong>
                        {attempt.dateRetry ? ` · ${formatDateTime(attempt.dateRetry)}` : ""}
                      </span>
                      <StatusPill label={status.label} tone={status.tone} />
                      {attempt.reference && (
                        <span className="basis-full font-mono text-[11px] text-slate">{attempt.reference}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

type Props = {
  items: TimelineItem[];
  /** Set when the cycles could not be loaded; the other events are still shown. */
  cyclesError?: string;
};

export function ActivityTimeline({ items, cyclesError }: Props) {
  console.log
  return (
    <aside
      aria-label="Activity timeline"
      className="flex min-w-0 flex-[1_1_340px] flex-col gap-1 rounded-xl border border-line bg-white px-5 py-[18px]"
    >
      <h2 className="m-0 mb-2 text-[15px] font-bold">Activity timeline</h2>
      {cyclesError && (
        <p role="alert" className="m-0 mb-1 rounded-lg bg-danger-bg px-3 py-2 text-xs text-danger">
          Billing cycles could not be loaded. {cyclesError}
        </p>
      )}
      {items.length === 0 ? (
        <p className="m-0 text-[13px] text-slate">No dates are recorded for this subscription yet.</p>
      ) : (
        <ol className="m-0 flex list-none flex-col p-0">
          {items.map((item, index) =>
            item.kind === "cycle" ? (
              <CycleRow key={item.cycleId} cycle={item} />
            ) : (
              <EventRow key={`${item.title}-${index}`} event={item} />
            ),
          )}
        </ol>
      )}
    </aside>
  );
}

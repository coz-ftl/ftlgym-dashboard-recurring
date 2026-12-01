"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatShortDate } from "@/features/dashboard/format";
import { buildStageTabs, filterByStage } from "../filters";
import {
  graceDeadlineForMonth,
  graceDurationLabel,
  retryScheduleFooter,
  retryScheduleLabel,
  retriesTotal,
  suspendAfterLabel,
} from "../rules";
import type { RecoveryCase, StageFilter } from "../types";
import { useRecoveryRules } from "../useRecoveryRules";
import { RecoveryTable } from "./RecoveryTable";
import { RecoveryToast } from "./RecoveryToast";
import { StageTabs } from "./StageTabs";

type Props = {
  rows: RecoveryCase[];
  /** Snapshot "today" (YYYY-MM-DD), used for grace countdown. */
  today: string;
};

/**
 * Interactive recovery queue.
 * Stage tabs filter the table. Retry / Remind / Review only show a toast for now
 * (no write API yet). Grace / retry copy comes from the shared recovery rules.
 */
export function RecoveryView({ rows, today }: Props) {
  const rules = useRecoveryRules();
  const [stage, setStage] = useState<StageFilter>("all");
  const [toast, setToast] = useState("");

  const totalRetries = retriesTotal(rules);
  // Keep row retry totals aligned with the current rules (dummy rows were built from the defaults).
  const syncedRows = useMemo(
    () => rows.map((row) => ({ ...row, retriesTotal: totalRetries })),
    [rows, totalRetries],
  );
  const tabs = useMemo(() => buildStageTabs(syncedRows, today), [syncedRows, today]);
  const filtered = useMemo(() => filterByStage(syncedRows, stage), [syncedRows, stage]);
  const graceCount = useMemo(() => filterByStage(syncedRows, "grace").length, [syncedRows]);

  const sampleGraceEnd = graceDeadlineForMonth(today.slice(0, 7), rules);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 max-w-[720px] text-[13px] leading-5 text-slate">
          Per recovery rules: grace {graceDurationLabel(rules)} · suspend after {suspendAfterLabel(rules)} ·
          retries {retryScheduleLabel(rules)} ({totalRetries} automatic). Sample day{" "}
          {formatShortDate(today)} — grace ends {formatShortDate(sampleGraceEnd)}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/recovery-rules"
            className="inline-flex h-10 items-center px-3 text-sm font-semibold text-blue-600 no-underline hover:underline"
          >
            Recovery rules
          </Link>
          <button
            type="button"
            disabled={graceCount === 0}
            onClick={() => setToast(`Reminder queued for ${graceCount} members in grace period.`)}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
          >
            Remind all in grace
          </button>
        </div>
      </div>

      <StageTabs tabs={tabs} selected={stage} onSelect={setStage} />

      <section aria-label="Recovery queue" className="overflow-hidden rounded-xl border border-line bg-white">
        <RecoveryTable
          rows={filtered}
          today={today}
          onRetry={(row) => setToast(`Retry submitted for ${row.memberName}.`)}
          onRemind={(row) => setToast(`Reminder sent to ${row.memberName}.`)}
          onReview={(row) => setToast(`Dispute case opened for Finance review · ${row.memberName}.`)}
        />
        <div className="border-t border-line bg-field-bg px-4 py-3 text-xs leading-[18px] text-slate">
          Manual retries respect the processing lock and are logged separately from the automatic
          retries ({retryScheduleFooter(rules)}). Actions only show a confirmation for now — write
          APIs are not connected yet. Change the schedule in{" "}
          <Link href="/recovery-rules" className="font-semibold text-blue-600 hover:underline">
            Recovery rules
          </Link>
          .
        </div>
      </section>

      <RecoveryToast message={toast} />
    </div>
  );
}

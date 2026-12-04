"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DATA_REFRESH_EVENT } from "@/components/layout/TopProgressBar";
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
import { type BulkKind, BulkActionModal } from "./BulkActionModal";
import { isSelectable, RecoveryTable } from "./RecoveryTable";
import { RecoveryToast } from "./RecoveryToast";
import { RemindModal } from "./RemindModal";
import { RetryPaymentModal } from "./RetryPaymentModal";
import { StageTabs } from "./StageTabs";

type Props = {
  rows: RecoveryCase[];
  /** Snapshot "today" (YYYY-MM-DD), used for grace countdown. */
  today: string;
};

/**
 * Interactive recovery queue.
 * Stage tabs filter the table. Retry opens a popup that emails the member a GymMaster payment link;
 * Remind opens a popup that emails a payment reminder (no link). Review only shows a toast for now
 * (no write API yet). Grace / retry copy comes from the
 * shared recovery rules.
 */
export function RecoveryView({ rows, today }: Props) {
  const rules = useRecoveryRules();
  const [stage, setStage] = useState<StageFilter>("all");
  const [toast, setToast] = useState("");
  // The case whose Retry popup (payment link) or Remind popup (reminder email) is open.
  const [retryRow, setRetryRow] = useState<RecoveryCase | null>(null);
  const [remindRow, setRemindRow] = useState<RecoveryCase | null>(null);
  const closeRetry = useCallback(() => setRetryRow(null), []);
  const closeRemind = useCallback(() => setRemindRow(null), []);

  // After a retry is recorded the server already has the new retry count; show it now, then
  // refresh again once the background reload of the recovery list has finished.
  const router = useRouter();
  const syncTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(syncTimer.current), []);

  const syncAfterRetry = useCallback(async () => {
    clearInterval(syncTimer.current);
    router.refresh();
    window.dispatchEvent(new Event(DATA_REFRESH_EVENT));

    const readFetchedAt = async () => {
      const res = await fetch("/api/data-status", { cache: "no-store" });
      const status = (await res.json()) as { recovery: { fetchedAt: number | null; refreshing: boolean } };
      return status.recovery;
    };

    let before: number | null;
    try {
      before = (await readFetchedAt()).fetchedAt;
    } catch {
      return; // the instant update above is already on screen
    }

    const started = Date.now();
    let polling = false;
    syncTimer.current = setInterval(async () => {
      if (polling) return;
      polling = true;
      try {
        const now = await readFetchedAt();
        const done = !now.refreshing && now.fetchedAt !== before;
        if (done || Date.now() - started > 3 * 60_000) {
          clearInterval(syncTimer.current);
          if (done) router.refresh();
        }
      } catch {
        // retried on the next tick
      } finally {
        polling = false;
      }
    }, 2000);
  }, [router]);

  const totalRetries = retriesTotal(rules);
  // Retry counts come from the API; only the summary strip uses local Recovery Rules.
  const tabs = useMemo(() => buildStageTabs(rows), [rows]);
  const filtered = useMemo(() => filterByStage(rows, stage), [rows, stage]);

  // Bulk actions. Only ticked rows that are on screen count, so changing tab clears the ticks
  // rather than acting on rows the user can no longer see.
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [bulk, setBulk] = useState<{ kind: BulkKind; rows: RecoveryCase[]; skipped: number } | null>(null);
  const closeBulk = useCallback(() => setBulk(null), []);

  const selectableRows = useMemo(() => filtered.filter(isSelectable), [filtered]);
  const selectedRows = useMemo(
    () => selectableRows.filter((row) => selectedIds.has(row.id)),
    [selectableRows, selectedIds],
  );
  const selectedRetry = useMemo(() => selectedRows.filter((row) => row.actions.retry), [selectedRows]);
  const selectedRemind = useMemo(() => selectedRows.filter((row) => row.actions.remind), [selectedRows]);

  // "Remind all in grace" goes through the same popup, for every grace case that can be reminded.
  const graceRemindRows = useMemo(
    () => filterByStage(rows, "grace").filter((row) => row.actions.remind),
    [rows],
  );

  const changeStage = useCallback((next: StageFilter) => {
    setStage(next);
    setSelectedIds(new Set());
  }, []);
  const toggleRow = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const toggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      const everyTicked = selectableRows.length > 0 && selectableRows.every((row) => prev.has(row.id));
      return everyTicked ? new Set() : new Set(selectableRows.map((row) => row.id));
    });
  }, [selectableRows]);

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
          retries {retryScheduleLabel(rules)}.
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
            disabled={graceRemindRows.length === 0}
            onClick={() => setBulk({ kind: "remind", rows: graceRemindRows, skipped: 0 })}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
          >
            Remind all in grace
          </button>
        </div>
      </div>

      <StageTabs tabs={tabs} selected={stage} onSelect={changeStage} />

      <section aria-label="Recovery queue" className="overflow-hidden rounded-xl border border-line bg-white">
        {selectedRows.length > 0 && (
          <div
            role="region"
            aria-label="Bulk actions"
            className="flex flex-wrap items-center gap-2 border-b border-line bg-blue-50 px-4 py-2.5"
          >
            <span className="mr-auto text-[13px] font-semibold text-heading">
              {selectedRows.length} selected
            </span>
            <button
              type="button"
              disabled={selectedRetry.length === 0}
              onClick={() =>
                setBulk({ kind: "retry", rows: selectedRetry, skipped: selectedRows.length - selectedRetry.length })
              }
              className="h-8 rounded-lg border border-field-border bg-white px-3 text-[13px] font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
            >
              Retry ({selectedRetry.length})
            </button>
            <button
              type="button"
              disabled={selectedRemind.length === 0}
              onClick={() =>
                setBulk({ kind: "remind", rows: selectedRemind, skipped: selectedRows.length - selectedRemind.length })
              }
              className="h-8 rounded-lg border border-field-border bg-white px-3 text-[13px] font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
            >
              Remind ({selectedRemind.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="h-8 border-0 bg-transparent px-2 text-[13px] font-semibold text-blue-600 hover:underline"
            >
              Clear
            </button>
          </div>
        )}
        <RecoveryTable
          rows={filtered}
          today={today}
          onRetry={setRetryRow}
          onRemind={setRemindRow}
          onReview={(row) => setToast(`Dispute case opened for Finance review · ${row.memberName}.`)}
          selectedIds={selectedIds}
          onToggleRow={toggleRow}
          onToggleAll={toggleAll}
          onPaymentChecked={() => void syncAfterRetry()}
        />
      </section>

      {bulk && (
        <BulkActionModal
          kind={bulk.kind}
          rows={bulk.rows}
          skipped={bulk.skipped}
          onClose={closeBulk}
          onFinished={(doneIds) => {
            // Un-tick what went through; failed cases stay ticked so they can be sent again.
            setSelectedIds((prev) => {
              const next = new Set(prev);
              for (const id of doneIds) next.delete(id);
              return next;
            });
            if (bulk.kind === "retry" && doneIds.length > 0) void syncAfterRetry();
          }}
        />
      )}

      {retryRow && (
        <RetryPaymentModal
          key={retryRow.id}
          row={retryRow}
          onClose={closeRetry}
          onSent={() => {
            setToast(`Payment link emailed for ${retryRow.memberName}.`);
            void syncAfterRetry();
          }}
        />
      )}

      {remindRow && (
        <RemindModal
          key={remindRow.id}
          row={remindRow}
          onClose={closeRemind}
          onSent={() => setToast(`${remindRow.stage === "suspended" ? "Suspension notice" : "Reminder"} emailed for ${remindRow.memberName}.`)}
        />
      )}

      <RecoveryToast message={toast} />
    </div>
  );
}

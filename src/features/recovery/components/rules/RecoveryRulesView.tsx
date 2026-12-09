"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  loadConfiguredRecoveryRulesAction,
  loadPendingRecoveryRulesApprovalAction,
  submitRecoveryRulesApprovalAction,
} from "../../approvalActions";
import {
  buildExampleTimeline,
  DEFAULT_RECOVERY_RULES,
  graceDurationLabel,
  loadRecoveryRules,
  loadRecoveryRulesTableId,
  retryScheduleLabel,
  saveRecoveryRules,
  saveRecoveryRulesTableId,
  suspendAfterLabel,
  type RecoveryRules,
} from "../../rules";
import { RecoveryToast } from "../RecoveryToast";
import { RecoveryTimeline } from "./RecoveryTimeline";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "./RuleSection";
import { SaveRulesModal, type RuleChange } from "./SaveRulesModal";

const GRACE_DAY_OPTIONS = [5, 6, 7, 8, 10].map((d) => ({
  value: String(d),
  label: `${d} days · to the ${d}${d === 1 ? "st" : d === 2 ? "nd" : d === 3 ? "rd" : "th"}`,
}));

const SCHEDULE_OPTIONS = [
  { value: "1,7,14,25", label: "1 · 7 · 14 · 25" },
  { value: "25,1,10,20", label: "25 · 1 · 10 · 20" },
];

function scheduleSelectOptions(schedule: number[]): { value: string; label: string }[] {
  const value = schedule.join(",");
  const label = schedule.join(" · ");
  if (SCHEDULE_OPTIONS.some((option) => option.value === value)) return SCHEDULE_OPTIONS;
  return [{ value, label }, ...SCHEDULE_OPTIONS];
}

const RETRY_TIME_OPTIONS = [
  { value: "09:00 WIB", label: "09:00 WIB" },
  { value: "06:00 WIB", label: "06:00 WIB" },
  { value: "12:00 WIB", label: "12:00 WIB" },
];

function sameRules(a: RecoveryRules, b: RecoveryRules): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function onOff(value: boolean): string {
  return value ? "On" : "Off";
}

/** Diff between the saved rules and the draft, for the save dialog. */
function buildChanges(saved: RecoveryRules, draft: RecoveryRules): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: string, to: string, needsApproval = false) => {
    if (from !== to) changes.push({ label, from, to, needsApproval });
  };

  push("Grace Period · Enable grace period", onOff(saved.graceEnabled), onOff(draft.graceEnabled), true);
  // Duration and Suspend after share graceEndDay — count as one change.
  push(
    "Grace Period · Duration / Suspend after",
    `${graceDurationLabel(saved)} · ${suspendAfterLabel(saved)}`,
    `${graceDurationLabel(draft)} · ${suspendAfterLabel(draft)}`,
    true,
  );
  push(
    "Grace Period · Allow access during grace period",
    onOff(saved.graceAccess),
    onOff(draft.graceAccess),
    true,
  );

  push("Automatic Retry · Enable auto retry", onOff(saved.autoRetry), onOff(draft.autoRetry), true);
  push(
    "Automatic Retry · Retry schedule",
    retryScheduleLabel(saved),
    retryScheduleLabel(draft),
    true,
  );
  push("Automatic Retry · Retry time", saved.retryTime, draft.retryTime, true);

  return changes;
}

/**
 * Recovery Rules editor.
 * Live rules stay in localStorage for Payment Recovery.
 * Grace/suspension changes submit Approvals against param_recurring_recovery_rules.
 */
export function RecoveryRulesView() {
  const [saved, setSaved] = useState<RecoveryRules>(DEFAULT_RECOVERY_RULES);
  const [draft, setDraft] = useState<RecoveryRules>(DEFAULT_RECOVERY_RULES);
  const [tableId, setTableId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone?: "success" | "error" | "warning" } | null>(
    null,
  );
  const [pendingApproval, setPendingApproval] = useState<{
    approvalId: string;
    note?: string;
  } | null>(null);

  async function refreshPending() {
    const pending = await loadPendingRecoveryRulesApprovalAction();
    if (!pending.ok) {
      setPendingApproval(null);
      return;
    }
    if (pending.tableId) {
      saveRecoveryRulesTableId(pending.tableId);
      setTableId(pending.tableId);
    }
    if (pending.pending && pending.approvalId) {
      setPendingApproval({ approvalId: pending.approvalId, note: pending.note });
    } else {
      setPendingApproval(null);
    }
  }

  useEffect(() => {
    async function boot() {
      const local = loadRecoveryRules();
      const localTableId = loadRecoveryRulesTableId();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable in the browser
      setSaved(local);
      setDraft(local);
      setTableId(localTableId);

      const configured = await loadConfiguredRecoveryRulesAction(localTableId ?? undefined);
      if (configured.ok && configured.found) {
        setSaved(configured.rules);
        setDraft(configured.rules);
        setTableId(configured.tableId);
        saveRecoveryRules(configured.rules);
        saveRecoveryRulesTableId(configured.tableId);
      } else if (!configured.ok) {
        setToast({ message: configured.message, tone: "error" });
      }

      setReady(true);
      await refreshPending();
    }
    void boot();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const dirty = ready && !sameRules(saved, draft);
  const changes = useMemo(() => buildChanges(saved, draft), [saved, draft]);
  const timeline = useMemo(() => buildExampleTimeline(draft), [draft]);
  const lockedByPending = Boolean(pendingApproval);

  function patch(partial: Partial<RecoveryRules>) {
    if (lockedByPending) return;
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  async function confirmSave() {
    if (saving) return;

    // Every Recovery Rules save goes through Approvals (insert, or update when table_id exists).
    setSaving(true);
    const result = await submitRecoveryRulesApprovalAction(saved, draft, {
      tableId: tableId ?? undefined,
      note: reason.trim(),
    });
    setSaving(false);

    if (!result.ok) {
      setToast({ message: result.message, tone: "error" });
      return;
    }

    // Keep live rules unchanged until Approvals decides.
    setDraft(saved);
    setModalOpen(false);
    setReason("");
    await refreshPending();
    setToast({
      message: result.alreadyPending
        ? "Recovery Rules already has a pending approval. Open Approvals to review it."
        : result.mode === "insert"
          ? "Sent to Approvals (insert). Current rules stay active."
          : "Sent to Approvals. Current rules stay active.",
      tone: result.alreadyPending ? "warning" : "success",
    });
  }

  const graceRows: RuleRow[] = [
    toggleRow({
      id: "graceEnabled",
      label: "Enable grace period",
      description: "Membership stays active while the member updates the card or pays.",
      value: draft.graceEnabled,
      onChange: (graceEnabled) => patch({ graceEnabled }),
    }),
    selectRow({
      id: "graceEndDay",
      label: "Duration",
      description: "Counted from the due date (the 1st).",
      value: String(draft.graceEndDay),
      options: GRACE_DAY_OPTIONS,
      onChange: (value) => patch({ graceEndDay: Number(value) }),
    }),
    toggleRow({
      id: "graceAccess",
      label: "Allow access during grace period",
      description: "Gym entry and class booking stay open.",
      value: draft.graceAccess,
      onChange: (graceAccess) => patch({ graceAccess }),
    }),
  ];

  const retryRows: RuleRow[] = [
    toggleRow({
      id: "autoRetry",
      label: "Enable auto retry",
      description: "Retry the saved card on the schedule below.",
      value: draft.autoRetry,
      onChange: (autoRetry) => patch({ autoRetry }),
    }),
    selectRow({
      id: "retrySchedule",
      label: "Retry schedule",
      description: "From the billing run to the end of grace.",
      value: draft.retrySchedule.join(","),
      options: scheduleSelectOptions(draft.retrySchedule),
      onChange: (value) => patch({ retrySchedule: value.split(",").map(Number) }),
    }),
    selectRow({
      id: "retryTime",
      label: "Retry time",
      description: "Runs with the daily billing job.",
      value: draft.retryTime,
      options: RETRY_TIME_OPTIONS,
      onChange: (retryTime) => patch({ retryTime }),
    }),
  ];

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Link
          href="/recovery-queue"
          className="inline-flex h-10 items-center px-3 text-sm font-semibold text-blue-600 no-underline hover:underline"
        >
          Payment Recovery
        </Link>
        {dirty && (
          <span className="inline-flex h-[26px] items-center rounded-full bg-info-bg px-2.5 text-xs font-bold text-info">
            {changes.length} unsaved change{changes.length === 1 ? "" : "s"}
          </span>
        )}
        <button
          type="button"
          disabled={!dirty || lockedByPending}
          onClick={discard}
          className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
        >
          Discard
        </button>
        {lockedByPending ? (
          <Link
            href={`/approvals?focus=${encodeURIComponent(pendingApproval!.approvalId)}`}
            className="inline-flex h-10 items-center rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white no-underline hover:opacity-95"
          >
            Open Approvals
          </Link>
        ) : (
          <button
            type="button"
            disabled={!dirty}
            onClick={() => setModalOpen(true)}
            className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
          >
            Save changes
          </button>
        )}
      </div>

      {pendingApproval && (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-warning/30 bg-warning-bg px-4 py-3 text-[13px] leading-5 text-warning"
        >
          <span>
            <strong>Waiting in Approvals.</strong> Grace / suspension changes are pending
            {pendingApproval.note ? ` — ${pendingApproval.note}` : ""}. Current live rules stay active.
          </span>
          <Link
            href={`/approvals?focus=${encodeURIComponent(pendingApproval.approvalId)}`}
            className="inline-flex h-9 items-center rounded-lg border border-warning/40 bg-white px-3 text-[13px] font-semibold text-heading no-underline hover:bg-field-bg"
          >
            Review in Approvals
          </Link>
        </div>
      )}

      <RecoveryTimeline nodes={timeline} graceEndDay={draft.graceEndDay} />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        <RuleSection
          title="Grace Period"
          description="Time a member gets to fix a failed payment."
          rows={graceRows}
        />
        <RuleSection
          title="Automatic Retry"
          description="Retries use the saved card; duplicate-charge protection applies."
          rows={retryRows}
        />
      </div>

      {modalOpen && (
        <SaveRulesModal
          changes={changes}
          reason={reason}
          busy={saving}
          onReasonChange={setReason}
          onCancel={() => {
            if (saving) return;
            setModalOpen(false);
            setReason("");
          }}
          onConfirm={confirmSave}
        />
      )}

      {toast && <RecoveryToast message={toast.message} tone={toast.tone} />}
    </div>
  );
}

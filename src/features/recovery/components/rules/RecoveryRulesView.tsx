"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  buildExampleTimeline,
  DEFAULT_RECOVERY_RULES,
  finalCutoffLabel,
  graceDurationLabel,
  loadRecoveryRules,
  retryScheduleLabel,
  saveRecoveryRules,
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

const RETRY_TIME_OPTIONS = [
  { value: "09:00 WIB", label: "09:00 WIB" },
  { value: "06:00 WIB", label: "06:00 WIB" },
  { value: "12:00 WIB", label: "12:00 WIB" },
];

const CUTOFF_OPTIONS = [14, 30, 45, 60].map((d) => ({
  value: String(d),
  label: `${d} days after suspension`,
}));

const SUSPENDED_OPTIONS = [
  { value: "Block entry and bookings", label: "Block entry and bookings" },
  { value: "Block entry only", label: "Block entry only" },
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
  push("Grace Period · Allow access during grace period", onOff(saved.graceAccess), onOff(draft.graceAccess));

  push("Automatic Retry · Enable auto retry", onOff(saved.autoRetry), onOff(draft.autoRetry));
  push("Automatic Retry · Retry schedule", retryScheduleLabel(saved), retryScheduleLabel(draft));
  push("Automatic Retry · Retry time", saved.retryTime, draft.retryTime);
  push("Automatic Retry · Try backup card", onOff(saved.tryBackupCard), onOff(draft.tryBackupCard));
  push(
    "Automatic Retry · Stop retries on hard declines",
    onOff(saved.stopOnHardDecline),
    onOff(draft.stopOnHardDecline),
  );

  push("Suspension · Enable auto suspend", onOff(saved.autoSuspend), onOff(draft.autoSuspend), true);
  push("Suspension · While suspended", saved.whileSuspended, draft.whileSuspended);
  push("Suspension · Final cut-off", finalCutoffLabel(saved), finalCutoffLabel(draft));

  push("Reactivation · Auto reactivate after payment", onOff(saved.autoReactivate), onOff(draft.autoReactivate));
  push(
    "Reactivation · Require outstanding settlement",
    onOff(saved.requireSettlement),
    onOff(draft.requireSettlement),
  );
  push(
    "Reactivation · Resume original billing schedule",
    onOff(saved.resumeBillingSchedule),
    onOff(draft.resumeBillingSchedule),
  );
  push(
    "Reactivation · Keep price protection on recovery",
    onOff(saved.keepPriceProtection),
    onOff(draft.keepPriceProtection),
  );

  return changes;
}

/**
 * Recovery Rules editor.
 * Draft edits stay local until Save; confirmed rules are written to localStorage so
 * Payment Recovery can read the same values.
 */
export function RecoveryRulesView() {
  const [saved, setSaved] = useState<RecoveryRules>(DEFAULT_RECOVERY_RULES);
  const [draft, setDraft] = useState<RecoveryRules>(DEFAULT_RECOVERY_RULES);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const loaded = loadRecoveryRules();
    setSaved(loaded);
    setDraft(loaded);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const dirty = ready && !sameRules(saved, draft);
  const changes = useMemo(() => buildChanges(saved, draft), [saved, draft]);
  const timeline = useMemo(() => buildExampleTimeline(draft), [draft]);

  // console.log({draft});

  function patch(partial: Partial<RecoveryRules>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  function confirmSave() {
    const needsApproval = changes.some((c) => c.needsApproval);
    if (needsApproval) {
      // Prototype: approval path clears the draft and leaves saved rules active.
      setDraft(saved);
      setModalOpen(false);
      setReason("");
      setToast("Sent to Director approval. Current rules stay active.");
      return;
    }
    saveRecoveryRules(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("Recovery rules saved. Payment Recovery will use these values.");
  }

  const graceRows: RuleRow[] = [
    toggleRow({
      id: "graceEnabled",
      label: "Enable grace period",
      description: "Membership stays active while the member updates the card or pays.",
      value: draft.graceEnabled,
      lock: "Director approval",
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
      options: SCHEDULE_OPTIONS,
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
          disabled={!dirty}
          onClick={discard}
          className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
        >
          Discard
        </button>
        <button
          type="button"
          disabled={!dirty}
          onClick={() => setModalOpen(true)}
          className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
        >
          Save changes
        </button>
      </div>

      <RecoveryTimeline
        nodes={timeline}
        graceEndDay={draft.graceEndDay}
        autoSuspend={draft.autoSuspend}
      />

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
          onReasonChange={setReason}
          onCancel={() => {
            setModalOpen(false);
            setReason("");
          }}
          onConfirm={confirmSave}
        />
      )}

      <RecoveryToast message={toast} />
    </div>
  );
}

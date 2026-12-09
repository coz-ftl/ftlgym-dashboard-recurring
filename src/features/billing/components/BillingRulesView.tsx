"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  loadConfiguredBillingRulesAction,
  loadPendingBillingRulesApprovalAction,
  submitBillingRulesApprovalAction,
} from "../approvalActions";
import {
  DAILY_RATE_LABEL,
  DEFAULT_BILLING_RULES,
  loadBillingRules,
  loadBillingRulesTableId,
  ROUNDING_LABEL,
  saveBillingRules,
  saveBillingRulesTableId,
  type BillingRules,
} from "../rules";
import {
  DEFAULT_SIM_ENDS,
  DEFAULT_SIM_REGISTRATION,
  simulateBilling,
  type MemberType,
} from "../simulation";
import { BillingCard, FieldGrid, SelectField, ToggleRow } from "./BillingFields";
import { BillingSimulation } from "./BillingSimulation";

function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

function sameRules(a: BillingRules, b: BillingRules): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

const onOff = (value: boolean) => (value ? "On" : "Off");

/** Diff between the saved rules and the draft, for the save dialog. */
function buildChanges(saved: BillingRules, draft: BillingRules): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: string, to: string) => {
    if (from !== to) changes.push({ label, from, to, needsApproval: true });
  };

  push("Daily rate", DAILY_RATE_LABEL[saved.dailyRateBasis], DAILY_RATE_LABEL[draft.dailyRateBasis]);
  push("Rounding", ROUNDING_LABEL[saved.rounding], ROUNDING_LABEL[draft.rounding]);
  push("Proration", onOff(saved.prorationEnabled), onOff(draft.prorationEnabled));

  return changes;
}

/**
 * Billing Rules editor.
 * Saves submit Approvals against param_recurring_billing_rules (approval keys only).
 */
export function BillingRulesView() {
  const [saved, setSaved] = useState<BillingRules>(DEFAULT_BILLING_RULES);
  const [draft, setDraft] = useState<BillingRules>(DEFAULT_BILLING_RULES);
  const [tableId, setTableId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone?: "success" | "error" | "warning" } | null>(
    null,
  );
  const [pendingApproval, setPendingApproval] = useState<{ approvalId: string } | null>(null);

  const [memberType, setMemberType] = useState<MemberType>("new");
  const [registration, setRegistration] = useState(DEFAULT_SIM_REGISTRATION);
  const [currentEnds, setCurrentEnds] = useState(DEFAULT_SIM_ENDS);

  async function refreshPending() {
    const pending = await loadPendingBillingRulesApprovalAction();
    if (!pending.ok) {
      setPendingApproval(null);
      return;
    }
    if (pending.tableId) {
      saveBillingRulesTableId(pending.tableId);
      setTableId(pending.tableId);
    }
    if (pending.pending && pending.approvalId) {
      setPendingApproval({ approvalId: pending.approvalId });
    } else {
      setPendingApproval(null);
    }
  }

  useEffect(() => {
    async function boot() {
      const local = loadBillingRules();
      const localTableId = loadBillingRulesTableId();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(local);
      setDraft(local);
      setTableId(localTableId);

      const configured = await loadConfiguredBillingRulesAction(localTableId ?? undefined);
      if (configured.ok && configured.found) {
        setSaved(configured.rules);
        setDraft(configured.rules);
        setTableId(configured.tableId);
        saveBillingRules(configured.rules);
        saveBillingRulesTableId(configured.tableId);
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
  const simulation = useMemo(
    () => simulateBilling(draft, { memberType, registration, currentEnds }),
    [draft, memberType, registration, currentEnds],
  );
  const lockedByPending = Boolean(pendingApproval);

  function patch(partial: Partial<BillingRules>) {
    if (lockedByPending) return;
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  async function confirmSave() {
    if (saving) return;

    setSaving(true);
    const result = await submitBillingRulesApprovalAction(saved, draft, {
      tableId: tableId ?? undefined,
      note: reason.trim(),
    });
    setSaving(false);

    if (!result.ok) {
      setToast({ message: result.message, tone: "error" });
      return;
    }

    setDraft(saved);
    setModalOpen(false);
    setReason("");
    await refreshPending();
    setToast({
      message: result.alreadyPending
        ? "Billing Rules already has a pending approval. Open Approvals to review it."
        : result.mode === "insert"
          ? "Sent to Approvals (insert). Current rules stay in effect."
          : "Sent to Approvals. Current rules stay in effect.",
      tone: result.alreadyPending ? "warning" : "success",
    });
  }

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {dirty && (
          <span className="inline-flex h-[26px] items-center rounded-full bg-info-bg px-2.5 text-xs font-bold text-info">
            {changes.length} unsaved change{changes.length === 1 ? "" : "s"}
          </span>
        )}
        <Link
          href="/audit-log"
          className="inline-flex h-10 items-center px-3 text-sm font-semibold text-blue-600 no-underline hover:underline"
        >
          View change history
        </Link>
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
            <strong>Waiting in Approvals.</strong> Billing rule changes are pending. Current rules stay
            active.
          </span>
          <Link
            href={`/approvals?focus=${encodeURIComponent(pendingApproval.approvalId)}`}
            className="inline-flex h-9 items-center rounded-lg border border-warning/40 bg-white px-3 text-[13px] font-semibold text-heading no-underline hover:bg-field-bg"
          >
            Review in Approvals
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <BillingCard
            title="First Period · Proration"
            description="Members pay only for the days left in the month they start."
            tag="A1 · Needs business approval"
          >
            <FieldGrid>
              <SelectField
                id="billing-basis"
                label="Daily rate"
                tag="A1"
                hint="Starting on the 1st = full month, no proration."
                value={draft.dailyRateBasis}
                options={toOptions(DAILY_RATE_LABEL)}
                onChange={(value) => patch({ dailyRateBasis: value as BillingRules["dailyRateBasis"] })}
              />
              <SelectField
                id="billing-rounding"
                label="Rounding"
                hint="Never above the full monthly price."
                value={draft.rounding}
                options={toOptions(ROUNDING_LABEL)}
                onChange={(value) => patch({ rounding: value as BillingRules["rounding"] })}
              />
            </FieldGrid>
            <ToggleRow
              label="Proration on"
              description="Off = the first period is charged as a full month."
              value={draft.prorationEnabled}
              onChange={(prorationEnabled) => patch({ prorationEnabled })}
            />
          </BillingCard>
        </div>

        <BillingSimulation
          simulation={simulation}
          dirty={dirty}
          memberType={memberType}
          registration={registration}
          currentEnds={currentEnds}
          onMemberType={setMemberType}
          onRegistration={setRegistration}
          onCurrentEnds={setCurrentEnds}
        />
      </div>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="billing-rules"
          title="Save billing rule changes?"
          note="Applies to subscriptions created after the change takes effect. Existing subscriptions keep their current schedule."
          approvalNote={
            <>
              Changes go to <strong>Approvals</strong>. Current rules stay active until
              approved.
            </>
          }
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

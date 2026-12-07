"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  clampRunDay,
  DAILY_RATE_LABEL,
  DEFAULT_BILLING_RULES,
  EXISTING_FIRST_LABEL,
  loadBillingRules,
  ordinal,
  PENDING_LABEL,
  ROUNDING_LABEL,
  RUN_DAY_MAX,
  RUN_DAY_MIN,
  saveBillingRules,
  type BillingRules,
} from "../rules";
import {
  DEFAULT_SIM_ENDS,
  DEFAULT_SIM_REGISTRATION,
  simulateBilling,
  type MemberType,
} from "../simulation";
import {
  BillingCard,
  FieldGrid,
  LockedField,
  NumberSuffixField,
  SelectField,
  TextField,
  ToggleRow,
} from "./BillingFields";
import { BillingSimulation } from "./BillingSimulation";

function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

function sameRules(a: BillingRules, b: BillingRules): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

const onOff = (value: boolean) => (value ? "On" : "Off");

/** Diff between the saved rules and the draft, for the save dialog. Price-affecting rules need approval. */
function buildChanges(saved: BillingRules, draft: BillingRules): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: string, to: string, needsApproval = false) => {
    if (from !== to) changes.push({ label, from, to, needsApproval });
  };

  push("Billing run day", ordinal(saved.runDay), ordinal(draft.runDay), true);
  push("Billing time", saved.billingTime, draft.billingTime);
  push("Daily rate", DAILY_RATE_LABEL[saved.dailyRateBasis], DAILY_RATE_LABEL[draft.dailyRateBasis], true);
  push("Rounding", ROUNDING_LABEL[saved.rounding], ROUNDING_LABEL[draft.rounding], true);
  push(
    "Existing members · first period",
    EXISTING_FIRST_LABEL[saved.existingFirstPeriod],
    EXISTING_FIRST_LABEL[draft.existingFirstPeriod],
    true,
  );
  push("Proration", onOff(saved.prorationEnabled), onOff(draft.prorationEnabled), true);
  push("Duplicate billing prevention", onOff(saved.duplicatePrevention), onOff(draft.duplicatePrevention));
  push("Payment processing lock", onOff(saved.processingLock), onOff(draft.processingLock));
  push("Pending payment handling", PENDING_LABEL[saved.pendingHandling], PENDING_LABEL[draft.pendingHandling]);

  return changes;
}

/**
 * Billing Rules editor.
 * Draft edits stay local until Save; confirmed rules are written to localStorage until an API exists.
 * The simulation always previews the draft, so changes can be checked before saving.
 */
export function BillingRulesView() {
  const [saved, setSaved] = useState<BillingRules>(DEFAULT_BILLING_RULES);
  const [draft, setDraft] = useState<BillingRules>(DEFAULT_BILLING_RULES);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  const [memberType, setMemberType] = useState<MemberType>("new");
  const [registration, setRegistration] = useState(DEFAULT_SIM_REGISTRATION);
  const [currentEnds, setCurrentEnds] = useState(DEFAULT_SIM_ENDS);

  // localStorage only exists in the browser, so the saved rules load after the first render.
  useEffect(() => {
    const loaded = loadBillingRules();
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
  const simulation = useMemo(
    () => simulateBilling(draft, { memberType, registration, currentEnds }),
    [draft, memberType, registration, currentEnds],
  );

  function patch(partial: Partial<BillingRules>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  function confirmSave() {
    const needsApproval = changes.some((c) => c.needsApproval);
    if (needsApproval) {
      // Prototype: the approval path clears the draft and leaves the saved rules active.
      setDraft(saved);
      setModalOpen(false);
      setReason("");
      setToast("Sent to Director approval. Current rules stay in effect.");
      return;
    }
    saveBillingRules(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("Billing rules saved.");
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

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <BillingCard
            title="General Billing"
            description="Membership months follow the calendar: the 1st to the last day."
          >
            <FieldGrid>
              <LockedField
                id="billing-period"
                label="Billing period"
                hint="Monthly only in this release."
                value="Calendar month (1st – last day)"
              />
              <NumberSuffixField
                id="billing-run-day"
                label="Billing run starts"
                tag="A1"
                hint="First charge attempt for the next month; retries follow until the due date."
                suffix="of the month before"
                min={RUN_DAY_MIN}
                max={RUN_DAY_MAX}
                value={draft.runDay}
                onChange={(runDay) => patch({ runDay })}
                onCommit={() => patch({ runDay: clampRunDay(draft.runDay || saved.runDay) })}
              />
              <LockedField
                id="billing-due"
                label="Due date"
                hint="Unpaid on the due date → grace period starts."
                value="1st of the month"
              />
              <TextField
                id="billing-time"
                label="Billing time"
                hint="Daily run start time, WIB."
                type="time"
                value={draft.billingTime}
                onChange={(billingTime) => patch({ billingTime })}
              />
            </FieldGrid>
          </BillingCard>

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
              <LockedField
                id="billing-late-join"
                label="Joining on or after the run day"
                hint="The run for next month has already started."
                value="Next month charged with the first payment"
              />
              <SelectField
                id="billing-existing-first"
                label="Existing members · first period"
                tag="A2"
                hint="AutoPay starts the day after the paid period ends."
                value={draft.existingFirstPeriod}
                options={toOptions(EXISTING_FIRST_LABEL)}
                onChange={(value) =>
                  patch({ existingFirstPeriod: value as BillingRules["existingFirstPeriod"] })
                }
              />
            </FieldGrid>
            <ToggleRow
              label="Proration on"
              description="Off = the first period is charged as a full month."
              value={draft.prorationEnabled}
              onChange={(prorationEnabled) => patch({ prorationEnabled })}
            />
          </BillingCard>

          <BillingCard
            title="Billing Protection"
            description="Safeguards against double charges and gateway delays."
          >
            <div className="flex flex-col">
              <ToggleRow
                label="Duplicate billing prevention"
                description="One successful charge per subscription per month. Retries reuse the same idempotency key."
                value={draft.duplicatePrevention}
                onChange={(duplicatePrevention) => patch({ duplicatePrevention })}
              />
              <ToggleRow
                label="Payment processing lock"
                description="While a charge is pending, block member Pay Now and admin retries on the same invoice."
                value={draft.processingLock}
                onChange={(processingLock) => patch({ processingLock })}
              />
            </div>
            <SelectField
              id="billing-pending"
              label="Pending payment handling"
              hint="Covers delayed or duplicated gateway webhooks."
              value={draft.pendingHandling}
              options={toOptions(PENDING_LABEL)}
              onChange={(value) => patch({ pendingHandling: value as BillingRules["pendingHandling"] })}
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
              Billing-rule changes need <strong>Director approval</strong>. Current rules stay active until approved.
            </>
          }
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

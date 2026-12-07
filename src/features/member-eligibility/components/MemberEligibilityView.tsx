"use client";

import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  DEFAULT_ELIGIBILITY_SETTINGS,
  loadEligibilitySettings,
  saveEligibilitySettings,
  type EligibilitySettings,
} from "../rules";

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: EligibilitySettings, b: EligibilitySettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings, for the save dialog. Registration rules need Management approval. */
function buildChanges(saved: EligibilitySettings, draft: EligibilitySettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean, needsApproval: boolean) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval });
  };

  push("New Members · Registration eligibility", saved.newRegistration, draft.newRegistration, true);
  push(
    "New Members · Outstanding payment restriction",
    saved.newOutstandingBlock,
    draft.newOutstandingBlock,
    false,
  );
  push(
    "Existing Active Members · Registration eligibility",
    saved.existingRegistration,
    draft.existingRegistration,
    true,
  );
  push(
    "Existing Active Members · Outstanding payment restriction",
    saved.existingOutstandingBlock,
    draft.existingOutstandingBlock,
    false,
  );
  push("Former Members · Registration eligibility", saved.formerRegistration, draft.formerRegistration, true);
  push(
    "Former Members · Outstanding payment restriction",
    saved.formerOutstandingBlock,
    draft.formerOutstandingBlock,
    false,
  );
  push("Shared Checks · Duplicate account check", saved.duplicateCheck, draft.duplicateCheck, false);
  push("Shared Checks · Blacklist check", saved.blacklistCheck, draft.blacklistCheck, false);
  push("Shared Checks · ID verification for new members", saved.idVerification, draft.idVerification, false);

  return changes;
}

/** Fixed path rules shown for reference; the release does not allow changing them. */
const newRows = (draft: EligibilitySettings, patch: (p: Partial<EligibilitySettings>) => void): RuleRow[] => [
  toggleRow({
    id: "new-reg",
    label: "Registration eligibility",
    description: "Allow new sign-ups through Monthly AutoPay in the Stride App.",
    value: draft.newRegistration,
    lock: "Management approval",
    onChange: (newRegistration) => patch({ newRegistration }),
  }),
  selectRow({
    id: "new-initial",
    label: "Initial payment",
    description: "Days left in the start month, prorated by day.",
    value: "Prorated to month end",
    options: [{ value: "Prorated to month end", label: "Prorated to month end" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "new-billing",
    label: "Monthly billing",
    description: "Each full month is charged before it starts.",
    value: "From the 25th · due the 1st",
    options: [{ value: "From the 25th · due the 1st", label: "From the 25th · due the 1st" }],
    tag: "A1",
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "new-activation",
    label: "Activation timing",
    description: "When gym access starts.",
    value: "Immediately after first payment",
    options: [{ value: "Immediately after first payment", label: "Immediately after first payment" }],
    disabled: true,
    onChange: () => {},
  }),
  toggleRow({
    id: "new-outstanding",
    label: "Outstanding payment restriction",
    description: "Block sign-up if the same KTP/passport has unpaid invoices on an old account.",
    value: draft.newOutstandingBlock,
    onChange: (newOutstandingBlock) => patch({ newOutstandingBlock }),
  }),
];

const existingRows = (
  draft: EligibilitySettings,
  patch: (p: Partial<EligibilitySettings>) => void,
): RuleRow[] => [
  toggleRow({
    id: "existing-reg",
    label: "Registration eligibility",
    description: "Allow active members to switch to AutoPay.",
    value: draft.existingRegistration,
    lock: "Management approval",
    onChange: (existingRegistration) => patch({ existingRegistration }),
  }),
  selectRow({
    id: "existing-statuses",
    label: "Eligible membership statuses",
    description: "Frozen members switch after their freeze ends.",
    value: "Active, Frozen (after resume)",
    options: [{ value: "Active, Frozen (after resume)", label: "Active, Frozen (after resume)" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "existing-initial",
    label: "Initial payment",
    description: "Prorated first period; nothing charged for days already paid.",
    value: "Prorated, on start date",
    options: [{ value: "Prorated, on start date", label: "Prorated, on start date" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "existing-billing",
    label: "Monthly billing",
    description: "Same as new members.",
    value: "From the 25th · due the 1st",
    options: [{ value: "From the 25th · due the 1st", label: "From the 25th · due the 1st" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "existing-activation",
    label: "Activation timing",
    description: "Remaining paid days are kept.",
    value: "Day after current period ends",
    options: [{ value: "Day after current period ends", label: "Day after current period ends" }],
    tag: "A2",
    disabled: true,
    onChange: () => {},
  }),
  toggleRow({
    id: "existing-outstanding",
    label: "Outstanding payment restriction",
    description: "Unpaid invoices must be settled before switching.",
    value: draft.existingOutstandingBlock,
    onChange: (existingOutstandingBlock) => patch({ existingOutstandingBlock }),
  }),
];

const formerRows = (draft: EligibilitySettings, patch: (p: Partial<EligibilitySettings>) => void): RuleRow[] => [
  toggleRow({
    id: "former-reg",
    label: "Registration eligibility",
    description: "Allow former members to rejoin through AutoPay.",
    value: draft.formerRegistration,
    lock: "Management approval",
    onChange: (formerRegistration) => patch({ formerRegistration }),
  }),
  selectRow({
    id: "former-statuses",
    label: "Eligible membership statuses",
    description: "Suspended AutoPay members recover instead of rejoining.",
    value: "Expired, Cancelled",
    options: [{ value: "Expired, Cancelled", label: "Expired, Cancelled" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "former-initial",
    label: "Initial payment",
    description: "Same as new members.",
    value: "Prorated to month end",
    options: [{ value: "Prorated to month end", label: "Prorated to month end" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "former-billing",
    label: "Monthly billing",
    description: "Same as new members.",
    value: "From the 25th · due the 1st",
    options: [{ value: "From the 25th · due the 1st", label: "From the 25th · due the 1st" }],
    disabled: true,
    onChange: () => {},
  }),
  selectRow({
    id: "former-activation",
    label: "Activation timing",
    description: "Access opens once payment succeeds.",
    value: "Immediately after payment",
    options: [{ value: "Immediately after payment", label: "Immediately after payment" }],
    disabled: true,
    onChange: () => {},
  }),
  toggleRow({
    id: "former-outstanding",
    label: "Outstanding payment restriction",
    description: "Balance from the previous membership must be settled first.",
    value: draft.formerOutstandingBlock,
    onChange: (formerOutstandingBlock) => patch({ formerOutstandingBlock }),
  }),
];

const sharedRows = (draft: EligibilitySettings, patch: (p: Partial<EligibilitySettings>) => void): RuleRow[] => [
  toggleRow({
    id: "duplicate",
    label: "Duplicate account check",
    description: "Match phone, email and KTP/passport so one person keeps one membership.",
    value: draft.duplicateCheck,
    onChange: (duplicateCheck) => patch({ duplicateCheck }),
  }),
  toggleRow({
    id: "blacklist",
    label: "Blacklist check",
    description: "Block AutoPay sign-up for members on the Horizon blacklist.",
    value: draft.blacklistCheck,
    onChange: (blacklistCheck) => patch({ blacklistCheck }),
  }),
  toggleRow({
    id: "id-verification",
    label: "ID verification for new members",
    description: "KTP or passport photo required before the first payment.",
    value: draft.idVerification,
    onChange: (idVerification) => patch({ idVerification }),
  }),
  selectRow({
    id: "banner",
    label: "Who sees the AutoPay banner",
    description: "Home promotion target (M01).",
    value: "Active and former members",
    options: [{ value: "Active and former members", label: "Active and former members" }],
    disabled: true,
    onChange: () => {},
  }),
];

/** Member detection flow shown above the sections (M04). */
const DETECTION_STEPS = [
  { title: "1 · Match account", text: "Phone, email and KTP/passport against Horizon member records." },
  { title: "2 · Read membership status", text: "Latest status and paid-until date, synced from GymMaster." },
  { title: "3 · Route", text: "No record → New · Active → Existing · Expired or cancelled → Former." },
];

/**
 * Member Eligibility editor.
 * Draft edits stay local until Save; confirmed settings are written to localStorage until an API exists.
 */
export function MemberEligibilityView() {
  const [saved, setSaved] = useState<EligibilitySettings>(DEFAULT_ELIGIBILITY_SETTINGS);
  const [draft, setDraft] = useState<EligibilitySettings>(DEFAULT_ELIGIBILITY_SETTINGS);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  // localStorage only exists in the browser, so the saved settings load after the first render.
  useEffect(() => {
    const loaded = loadEligibilitySettings();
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

  const dirty = ready && !sameSettings(saved, draft);
  const changes = useMemo(() => buildChanges(saved, draft), [saved, draft]);

  function patch(partial: Partial<EligibilitySettings>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  function confirmSave() {
    const needsApproval = changes.some((c) => c.needsApproval);
    if (needsApproval) {
      // Prototype: the approval path clears the draft and leaves the saved settings active.
      setDraft(saved);
      setModalOpen(false);
      setReason("");
      setToast("Sent to Management approval. Current rules stay active.");
      return;
    }
    saveEligibilitySettings(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("Eligibility rules saved.");
  }

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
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

      <section
        aria-label="Member detection"
        className="flex flex-col gap-3.5 rounded-xl border border-line bg-white px-[22px] py-[18px]"
      >
        <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">
          How the app picks a path (M04)
        </span>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
          {DETECTION_STEPS.map((step) => (
            <div key={step.title} className="flex flex-col gap-1 rounded-[10px] bg-canvas p-3.5">
              <span className="text-xs font-bold text-blue-600">{step.title}</span>
              <span className="text-[13px] leading-5 text-heading">{step.text}</span>
            </div>
          ))}
          <div className="flex flex-col gap-1 rounded-[10px] bg-warning-bg p-3.5">
            <span className="text-xs font-bold text-warning">Blocked</span>
            <span className="text-[13px] leading-5 text-warning">
              Blacklisted, or unpaid balance where restricted. Member sees “Contact support”.
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        <RuleSection
          title="New Members"
          description="No FTL membership record matches the account."
          tag="A1 · Needs business approval"
          rows={newRows(draft, patch)}
        />
        <RuleSection
          title="Existing Active Members"
          description="Active paid membership; switching to AutoPay."
          tag="A2 · Needs business approval"
          rows={existingRows(draft, patch)}
        />
        <RuleSection
          title="Former Members"
          description="Expired or cancelled membership; rejoining."
          rows={formerRows(draft, patch)}
        />
        <RuleSection
          title="Shared Checks"
          description="Run before any path is shown to the member."
          rows={sharedRows(draft, patch)}
        />
      </div>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="member-eligibility"
          title="Save eligibility changes?"
          note="Applies to new AutoPay sign-ups after saving. Members already on AutoPay are not affected."
          approvalNote={
            <>
              Opening or closing a member path needs <strong>Management approval</strong>. Current rules stay active
              until approved.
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

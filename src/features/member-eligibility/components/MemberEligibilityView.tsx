"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  loadConfiguredMemberEligibilityAction,
  loadPendingMemberEligibilityApprovalAction,
  submitMemberEligibilityApprovalAction,
} from "../approvalActions";
import {
  DEFAULT_ELIGIBILITY_SETTINGS,
  loadEligibilitySettings,
  loadEligibilityTableId,
  saveEligibilitySettings,
  saveEligibilityTableId,
  type EligibilitySettings,
} from "../rules";

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: EligibilitySettings, b: EligibilitySettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings, for the save dialog. */
function buildChanges(saved: EligibilitySettings, draft: EligibilitySettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval: true });
  };

  push("New Members · Registration eligibility", saved.newRegistration, draft.newRegistration);
  push(
    "Existing Active Members · Registration eligibility",
    saved.existingRegistration,
    draft.existingRegistration,
  );
  push("Former Members · Registration eligibility", saved.formerRegistration, draft.formerRegistration);
  push("Shared Checks · Duplicate account check", saved.duplicateCheck, draft.duplicateCheck);
  push("Shared Checks · Blacklist check", saved.blacklistCheck, draft.blacklistCheck);
  push("Shared Checks · ID verification for new members", saved.idVerification, draft.idVerification);

  return changes;
}

/** Fixed path rules shown for reference; the release does not allow changing them. */
const newRows = (draft: EligibilitySettings, patch: (p: Partial<EligibilitySettings>) => void): RuleRow[] => [
  toggleRow({
    id: "new-reg",
    label: "Registration eligibility",
    description: "Allow new sign-ups through Monthly AutoPay in the Stride App.",
    value: draft.newRegistration,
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
];

const formerRows = (draft: EligibilitySettings, patch: (p: Partial<EligibilitySettings>) => void): RuleRow[] => [
  toggleRow({
    id: "former-reg",
    label: "Registration eligibility",
    description: "Allow former members to rejoin through AutoPay.",
    value: draft.formerRegistration,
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
 * Saves submit Approvals against param_recurring_member_eligibility.
 */
export function MemberEligibilityView() {
  const router = useRouter();
  const [saved, setSaved] = useState<EligibilitySettings>(DEFAULT_ELIGIBILITY_SETTINGS);
  const [draft, setDraft] = useState<EligibilitySettings>(DEFAULT_ELIGIBILITY_SETTINGS);
  const [tableId, setTableId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone?: "success" | "error" | "warning" } | null>(
    null,
  );
  const [pendingApproval, setPendingApproval] = useState<{ approvalId: string } | null>(null);

  async function refreshPending() {
    const pending = await loadPendingMemberEligibilityApprovalAction();
    if (!pending.ok) {
      setPendingApproval(null);
      return;
    }
    if (pending.tableId) {
      saveEligibilityTableId(pending.tableId);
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
      const local = loadEligibilitySettings();
      const localTableId = loadEligibilityTableId();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(local);
      setDraft(local);
      setTableId(localTableId);

      const configured = await loadConfiguredMemberEligibilityAction(localTableId ?? undefined);
      if (configured.ok && configured.found) {
        setSaved(configured.settings);
        setDraft(configured.settings);
        setTableId(configured.tableId);
        saveEligibilitySettings(configured.settings);
        saveEligibilityTableId(configured.tableId);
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

  const dirty = ready && !sameSettings(saved, draft);
  const changes = useMemo(() => buildChanges(saved, draft), [saved, draft]);
  const lockedByPending = Boolean(pendingApproval);

  function patch(partial: Partial<EligibilitySettings>) {
    if (lockedByPending) return;
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  async function confirmSave() {
    if (saving) return;

    setSaving(true);
    const result = await submitMemberEligibilityApprovalAction(saved, draft, {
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

    if (result.approvalId) {
      router.push(`/approvals?focus=${encodeURIComponent(result.approvalId)}`);
      return;
    }

    setToast({
      message: result.alreadyPending
        ? "Member Eligibility already has a pending approval. Open Approvals to review it."
        : result.mode === "insert"
          ? "Sent to Approvals (insert). Current rules stay active."
          : "Sent to Approvals. Current rules stay active.",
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
            <strong>Waiting in Approvals.</strong> Member eligibility changes are pending. Current rules stay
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
          note="Applies to new AutoPay sign-ups after approval. Members already on AutoPay are not affected."
          approvalNote={
            <>
              Changes go to <strong>Approvals</strong>. Current rules stay active until approved.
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

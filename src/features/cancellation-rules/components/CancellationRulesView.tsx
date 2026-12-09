"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  loadConfiguredCancellationRulesAction,
  loadPendingCancellationRulesApprovalAction,
  submitCancellationRulesApprovalAction,
} from "../approvalActions";
import {
  CANCELLATION_ADMIN_FEE,
  CANCELLATION_CANCEL_BUTTON_AFTER,
  CANCELLATION_MINIMUM_COMMITMENT,
  DEFAULT_CANCELLATION_SETTINGS,
  loadCancellationSettings,
  loadCancellationTableId,
  saveCancellationSettings,
  saveCancellationTableId,
  type CancellationSettings,
} from "../rules";

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: CancellationSettings, b: CancellationSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings, for the save dialog. */
function buildChanges(saved: CancellationSettings, draft: CancellationSettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval: true });
  };

  push("Minimum Commitment · Show payment progress in the app", saved.showPaymentProgress, draft.showPaymentProgress);
  push("Cancelling AutoPay · Confirmation required", saved.confirmationRequired, draft.confirmationRequired);

  return changes;
}

const noop = () => {};

/**
 * Cancellation Rules editor.
 * Saves submit Approvals against param_recurring_cancel_rules.
 * The "Member preview" panel is a sample of the cancel screen from the design and does not change with the settings.
 */
export function CancellationRulesView() {
  const router = useRouter();
  const [saved, setSaved] = useState<CancellationSettings>(DEFAULT_CANCELLATION_SETTINGS);
  const [draft, setDraft] = useState<CancellationSettings>(DEFAULT_CANCELLATION_SETTINGS);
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
    const pending = await loadPendingCancellationRulesApprovalAction();
    if (!pending.ok) {
      setPendingApproval(null);
      return;
    }
    if (pending.tableId) {
      saveCancellationTableId(pending.tableId);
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
      const local = loadCancellationSettings();
      const localTableId = loadCancellationTableId();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(local);
      setDraft(local);
      setTableId(localTableId);

      const configured = await loadConfiguredCancellationRulesAction(localTableId ?? undefined);
      if (configured.ok && configured.found) {
        setSaved(configured.settings);
        setDraft(configured.settings);
        setTableId(configured.tableId);
        saveCancellationSettings(configured.settings);
        saveCancellationTableId(configured.tableId);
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

  function patch(partial: Partial<CancellationSettings>) {
    if (lockedByPending) return;
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  async function confirmSave() {
    if (saving) return;

    setSaving(true);
    const result = await submitCancellationRulesApprovalAction(saved, draft, {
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
        ? "Cancellation Rules already has a pending approval. Open Approvals to review it."
        : result.mode === "insert"
          ? "Sent to Approvals (insert). Current rules stay active."
          : "Sent to Approvals. Current rules stay active.",
      tone: result.alreadyPending ? "warning" : "success",
    });
  }

  const commitmentRows: RuleRow[] = [
    selectRow({
      id: "commitment",
      label: "Minimum commitment",
      description: "The prorated first payment doesn’t count.",
      value: `${CANCELLATION_MINIMUM_COMMITMENT} monthly payments`,
      options: [
        {
          value: `${CANCELLATION_MINIMUM_COMMITMENT} monthly payments`,
          label: `${CANCELLATION_MINIMUM_COMMITMENT} monthly payments`,
        },
      ],
      tag: "A6",
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "fee",
      label: "Cancellation admin fee",
      description: "Charged when the member confirms cancellation.",
      value: formatRupiah(CANCELLATION_ADMIN_FEE),
      options: [{ value: formatRupiah(CANCELLATION_ADMIN_FEE), label: formatRupiah(CANCELLATION_ADMIN_FEE) }],
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "cancel-button",
      label: "Cancel button",
      description: "Shown disabled in Manage AutoPay until then.",
      value: `Enabled after the ${CANCELLATION_CANCEL_BUTTON_AFTER}th payment`,
      options: [
        {
          value: `Enabled after the ${CANCELLATION_CANCEL_BUTTON_AFTER}th payment`,
          label: `Enabled after the ${CANCELLATION_CANCEL_BUTTON_AFTER}th payment`,
        },
      ],
      disabled: true,
      onChange: noop,
    }),
    toggleRow({
      id: "progress",
      label: "Show payment progress in the app",
      description: `“1 of ${CANCELLATION_MINIMUM_COMMITMENT}” and the date cancellation opens.`,
      value: draft.showPaymentProgress,
      onChange: (showPaymentProgress) => patch({ showPaymentProgress }),
    }),
  ];

  const cancellingRows: RuleRow[] = [
    toggleRow({
      id: "self-cancel",
      label: "Member can cancel in the app",
      description: "Profile › My Membership › Manage AutoPay.",
      value: true,
      lock: "Always on",
      disabled: true,
      onChange: noop,
    }),
    toggleRow({
      id: "confirm",
      label: "Confirmation required",
      description: "One warning screen before AutoPay is cancelled.",
      value: draft.confirmationRequired,
      onChange: (confirmationRequired) => patch({ confirmationRequired }),
    }),
  ];

  const afterRows: RuleRow[] = [
    selectRow({
      id: "final-month",
      label: "Final month",
      description:
        "Months are charged from the 25th before they start, so the current month is already paid and becomes the last.",
      value: "Month already charged",
      options: [{ value: "Month already charged", label: "Month already charged" }],
      tag: "A7",
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "stop-billing",
      label: "Stop future billing",
      description: "Scheduled charges are cancelled.",
      value: "Immediately",
      options: [{ value: "Immediately", label: "Immediately" }],
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "outstanding",
      label: "Outstanding payment handling",
      description: "If the member is in grace or suspended when cancelling.",
      value: "Outstanding amount stays due",
      options: [{ value: "Outstanding amount stays due", label: "Outstanding amount stays due" }],
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "after-cancel",
      label: "Protection after cancellation",
      description: "Shown to the member before they confirm (M21).",
      value: "Ends when AutoPay is turned off",
      options: [{ value: "Ends when AutoPay is turned off", label: "Ends when AutoPay is turned off" }],
      tag: "A7",
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "rejoin",
      label: "Rejoin price rule",
      description: "Price used when a former AutoPay member rejoins.",
      value: "Latest list price at rejoin",
      options: [{ value: "Latest list price at rejoin", label: "Latest list price at rejoin" }],
      disabled: true,
      onChange: noop,
    }),
    toggleRow({
      id: "warn",
      label: "Warn before protection is lost",
      description: "Turn-off screen must show the protected price and end date. Always on.",
      value: true,
      lock: "Required",
      disabled: true,
      onChange: noop,
    }),
  ];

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
            <strong>Waiting in Approvals.</strong> Cancellation rule changes are pending. Current rules stay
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

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
          <RuleSection
            title="Minimum Commitment"
            description="Members can’t cancel in the app until this ends (M20)."
            tag="A6 · Needs business approval"
            rows={commitmentRows}
          />
          <RuleSection
            title="Cancelling AutoPay"
            description="After the commitment, members do this themselves (M20–M22)."
            tag="A7 · Needs business approval"
            rows={cancellingRows}
          />
          <RuleSection title="After Cancelling" description="" rows={afterRows} />
        </div>

        <aside
          aria-label="Member preview"
          className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-white p-5 xl:sticky xl:top-20"
        >
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-[15px] font-bold">Member preview · M21</h2>
          </div>
          <div className="flex flex-col gap-2.5 rounded-[20px] border border-[#dce6f7] bg-info-bg p-4">
            <span className="text-[17px] font-extrabold">Before You Cancel AutoPay</span>
            <div className="flex flex-col gap-1.5 rounded-xl bg-white p-3 text-[13px]">
              <div className="flex justify-between">
                <span className="text-slate">Current monthly price</span>
                <strong>{formatRupiah(499_000)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate">Price protection end date</span>
                <strong>30 Nov 2029</strong>
              </div>
            </div>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-[18px] text-[13px] leading-[19px] text-heading">
              <li>Nothing is charged on 25 Apr.</li>
              <li>April is your last month. It was paid on 25 Mar.</li>
              <li>Cancellation fee {formatRupiah(CANCELLATION_ADMIN_FEE)}.</li>
              <li>Your current price protection will end.</li>
              <li>Rejoining uses the latest membership price.</li>
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <span className="flex h-10 items-center justify-center rounded-[10px] border border-[#c5d3f0] bg-white text-[13px] font-semibold text-navy-900">
                Keep My AutoPay
              </span>
              <span className="flex h-10 items-center justify-center rounded-[10px] border border-[#c5d3f0] bg-white text-[13px] font-semibold text-navy-900">
                Cancel AutoPay
              </span>
            </div>
          </div>
          <span className="text-xs leading-[18px] text-slate">
            Enabled after the {CANCELLATION_CANCEL_BUTTON_AFTER}th monthly payment. Both choices get equal weight.
          </span>
        </aside>
      </div>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="cancellation-rules"
          title="Save cancellation rule changes?"
          note="Applies to members who start AutoPay after approval. Current members keep the commitment they agreed to."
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

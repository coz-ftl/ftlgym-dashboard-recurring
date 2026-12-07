"use client";

import { useEffect, useMemo, useState } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  DEFAULT_CANCELLATION_SETTINGS,
  loadCancellationSettings,
  saveCancellationSettings,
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
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval: false });
  };

  push("Minimum Commitment · Show payment progress in the app", saved.showPaymentProgress, draft.showPaymentProgress);
  push("Cancelling AutoPay · Confirmation required", saved.confirmationRequired, draft.confirmationRequired);
  push("Retention · Show a retention offer", saved.retentionOffer, draft.retentionOffer);
  push("Retention · Ask for a reason", saved.askReason, draft.askReason);

  return changes;
}

const noop = () => {};

/**
 * Cancellation Rules editor.
 * Draft edits stay local until Save; confirmed settings are written to localStorage until an API exists.
 * The "Member preview" panel is a sample of the cancel screen from the design and does not change with the settings.
 */
export function CancellationRulesView() {
  const [saved, setSaved] = useState<CancellationSettings>(DEFAULT_CANCELLATION_SETTINGS);
  const [draft, setDraft] = useState<CancellationSettings>(DEFAULT_CANCELLATION_SETTINGS);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  // localStorage only exists in the browser, so the saved settings load after the first render.
  useEffect(() => {
    const loaded = loadCancellationSettings();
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

  function patch(partial: Partial<CancellationSettings>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  function confirmSave() {
    saveCancellationSettings(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("Cancellation rules saved.");
  }

  const commitmentRows: RuleRow[] = [
    selectRow({
      id: "commitment",
      label: "Minimum commitment",
      description: "The prorated first payment doesn’t count.",
      value: "4 monthly payments",
      options: [{ value: "4 monthly payments", label: "4 monthly payments" }],
      tag: "A6",
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "fee",
      label: "Cancellation admin fee",
      description: "Charged when the member confirms cancellation.",
      value: "Rp600.000",
      options: [{ value: "Rp600.000", label: "Rp600.000" }],
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "cancel-button",
      label: "Cancel button",
      description: "Shown disabled in Manage AutoPay until then.",
      value: "Enabled after the 4th payment",
      options: [{ value: "Enabled after the 4th payment", label: "Enabled after the 4th payment" }],
      disabled: true,
      onChange: noop,
    }),
    toggleRow({
      id: "progress",
      label: "Show payment progress in the app",
      description: "“1 of 4” and the date cancellation opens.",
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
    toggleRow({
      id: "price-warning",
      label: "Price protection warning",
      description: "Protected price and end date shown before confirming.",
      value: true,
      lock: "Always on",
      disabled: true,
      onChange: noop,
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
      id: "rejoin",
      label: "Rejoin price rule",
      description: "Set in Price Protection (B09).",
      value: "Latest list price",
      options: [{ value: "Latest list price", label: "Latest list price" }],
      disabled: true,
      onChange: noop,
    }),
  ];

  const retentionRows: RuleRow[] = [
    toggleRow({
      id: "retention",
      label: "Show a retention offer",
      description: "Only after the member confirms, never before the cancel button.",
      value: draft.retentionOffer,
      onChange: (retentionOffer) => patch({ retentionOffer }),
    }),
    toggleRow({
      id: "ask-reason",
      label: "Ask for a reason",
      description: "One-tap, skippable.",
      value: draft.askReason,
      onChange: (askReason) => patch({ askReason }),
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
          <RuleSection
            title="Retention"
            description="Optional, and never in the way."
            rows={retentionRows}
          />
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
              <li>Cancellation fee {formatRupiah(600_000)}.</li>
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
            Enabled after the 4th monthly payment. Both choices get equal weight.
          </span>
        </aside>
      </div>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="cancellation-rules"
          title="Save cancellation rule changes?"
          note="Applies to members who start AutoPay after saving. Current members keep the commitment they agreed to."
          approvalNote={
            <>
              Changes to cancellation terms need <strong>Director approval</strong>.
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

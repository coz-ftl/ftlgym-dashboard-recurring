"use client";

import { useEffect, useMemo, useState } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  DEFAULT_PRICE_PROTECTION_SETTINGS,
  loadPriceProtectionSettings,
  savePriceProtectionSettings,
  type PriceProtectionSettings,
} from "../rules";

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: PriceProtectionSettings, b: PriceProtectionSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings, for the save dialog. Rules marked "Director approval" need approval. */
function buildChanges(saved: PriceProtectionSettings, draft: PriceProtectionSettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean, needsApproval: boolean) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval });
  };

  push("Protection Rules · Enable price protection", saved.protectionEnabled, draft.protectionEnabled, true);
  push(
    "Payment Problems · Preserve protection during grace period",
    saved.preserveDuringGrace,
    draft.preserveDuringGrace,
    false,
  );
  push(
    "Admin Overrides · Allow protection extension requests",
    saved.extensionRequests,
    draft.extensionRequests,
    true,
  );
  push(
    "Admin Overrides · Allow monthly price override requests",
    saved.priceOverrideRequests,
    draft.priceOverrideRequests,
    true,
  );

  return changes;
}

const noop = () => {};

/** Sample member for the preview. Matches the design; does not change with the settings. */
const SAMPLE_PRICE = 499_000;
const SAMPLE_LIST_PRICE = 549_000;
/** Jul 2027 is 7 of the 36 protected months, so the marker sits at 19%. */
const MARKER_POSITION = "19%";

/**
 * Price Protection editor.
 * Draft edits stay local until Save; confirmed settings are written to localStorage until an API exists.
 */
export function PriceProtectionView() {
  const [saved, setSaved] = useState<PriceProtectionSettings>(DEFAULT_PRICE_PROTECTION_SETTINGS);
  const [draft, setDraft] = useState<PriceProtectionSettings>(DEFAULT_PRICE_PROTECTION_SETTINGS);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  // localStorage only exists in the browser, so the saved settings load after the first render.
  useEffect(() => {
    const loaded = loadPriceProtectionSettings();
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

  function patch(partial: Partial<PriceProtectionSettings>) {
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
      setToast("Sent to Director approval. Current rules stay active.");
      return;
    }
    savePriceProtectionSettings(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("Price protection rules saved.");
  }

  const protectionRows: RuleRow[] = [
    toggleRow({
      id: "enabled",
      label: "Enable price protection",
      description: "AutoPay members keep their agreed monthly price.",
      value: draft.protectionEnabled,
      lock: "Director approval",
      onChange: (protectionEnabled) => patch({ protectionEnabled }),
    }),
    selectRow({
      id: "duration",
      label: "Protection duration",
      description: "Price held for 36 months. Separate from the 4-month minimum commitment.",
      value: "36 months",
      options: [{ value: "36 months", label: "36 months" }],
      tag: "A6",
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "start-rule",
      label: "Protection start date rule",
      description: "When the protection period begins.",
      value: "First paid AutoPay period",
      options: [{ value: "First paid AutoPay period", label: "First paid AutoPay period" }],
      disabled: true,
      onChange: noop,
    }),
    selectRow({
      id: "end-rule",
      label: "When protection ends",
      description: "Member moves to the list price; a notice goes out first.",
      value: "List price · notify 30 days before",
      options: [{ value: "List price · notify 30 days before", label: "List price · notify 30 days before" }],
      disabled: true,
      onChange: noop,
    }),
  ];

  const paymentRows: RuleRow[] = [
    toggleRow({
      id: "grace",
      label: "Preserve protection during grace period",
      description: "Price stays protected during the 7-day grace period.",
      value: draft.preserveDuringGrace,
      tag: "A3",
      onChange: (preserveDuringGrace) => patch({ preserveDuringGrace }),
    }),
    selectRow({
      id: "after-suspension",
      label: "Protection after suspension",
      description: "Applies when the original subscription is recovered by paying.",
      value: "Kept if recovered within 30 days",
      options: [{ value: "Kept if recovered within 30 days", label: "Kept if recovered within 30 days" }],
      tag: "A4",
      disabled: true,
      onChange: noop,
    }),
  ];

  const cancellationRows: RuleRow[] = [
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

  const adminRows: RuleRow[] = [
    toggleRow({
      id: "extension",
      label: "Allow protection extension requests",
      description: "Management can request extra months for a member.",
      value: draft.extensionRequests,
      lock: "Director approval",
      onChange: (extensionRequests) => patch({ extensionRequests }),
    }),
    toggleRow({
      id: "override",
      label: "Allow monthly price override requests",
      description: "Individual price changes for one member.",
      value: draft.priceOverrideRequests,
      lock: "Director approval",
      onChange: (priceOverrideRequests) => patch({ priceOverrideRequests }),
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

      <section
        aria-label="Protection preview"
        className="flex flex-col gap-[18px] rounded-xl border border-line bg-white px-[22px] py-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-base font-bold">Preview</h2>
          <span className="text-xs text-slate">Sample member · registered 1 Dec 2026</span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-3">
          <div className="flex flex-col gap-1 rounded-[10px] bg-canvas p-3.5">
            <span className="text-xs text-slate">Member monthly price</span>
            <span className="text-xl font-extrabold tabular-nums">{formatRupiah(SAMPLE_PRICE)}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[10px] bg-canvas p-3.5">
            <span className="text-xs text-slate">Price protection</span>
            <span className="text-xl font-extrabold">36 months</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[10px] bg-canvas p-3.5">
            <span className="text-xs text-slate">Protection starts</span>
            <span className="text-xl font-extrabold">1 Dec 2026</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[10px] bg-success-bg p-3.5 text-success">
            <span className="text-xs">Protection ends</span>
            <span className="text-xl font-extrabold">30 Nov 2029</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="relative h-2.5 rounded-full bg-info-bg">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-full rounded-full bg-blue-600" />
            <span
              aria-hidden="true"
              className="absolute -top-1 h-[18px] w-1 rounded-sm bg-[#b45309]"
              style={{ left: MARKER_POSITION }}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate">
            <span>Dec 2026 · {formatRupiah(SAMPLE_PRICE)} locked</span>
            <span className="font-semibold text-warning">
              Jul 2027 · list price → {formatRupiah(SAMPLE_LIST_PRICE)}
            </span>
            <span>Nov 2029 · protection ends</span>
          </div>
        </div>

        <p className="m-0 text-[13px] leading-5 text-heading">
          If the list price rises to {formatRupiah(SAMPLE_LIST_PRICE)} in July 2027, this member still pays{" "}
          <strong>{formatRupiah(SAMPLE_PRICE)} until 30 Nov 2029</strong>. From December 2029 they pay the list
          price at that time, with 30 days’ notice. Turning off AutoPay ends protection immediately (A7).
        </p>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        <RuleSection
          title="Protection Rules"
          description="How long and when the protected price applies."
          tag="A6 · Needs business approval"
          rows={protectionRows}
        />
        <RuleSection
          title="Payment Problems"
          description="Effect of failed payments on the protected price."
          rows={paymentRows}
        />
        <RuleSection
          title="Cancellation and Rejoin"
          description="Effect of turning off AutoPay."
          tag="A7 · Needs business approval"
          rows={cancellationRows}
        />
        <RuleSection
          title="Admin Overrides"
          description="Exceptions handled through Approvals (B17)."
          rows={adminRows}
        />
      </div>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="price-protection"
          title="Save price protection changes?"
          note="Applies to new AutoPay subscriptions. Members who already have a protected price keep their current terms."
          approvalNote={
            <>
              Price protection changes need <strong>Director approval</strong>. Current rules stay active until
              approved.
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

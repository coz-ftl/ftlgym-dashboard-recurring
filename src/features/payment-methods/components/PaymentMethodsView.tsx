"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection } from "@/features/recovery/components/rules/RuleSection";
import { selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  DEFAULT_PAYMENT_METHOD_SETTINGS,
  loadPaymentMethodSettings,
  savePaymentMethodSettings,
  type CardNetwork,
  type PaymentMethodSettings,
} from "../rules";

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: PaymentMethodSettings, b: PaymentMethodSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings, for the save dialog. Network changes need Management approval. */
function buildChanges(saved: PaymentMethodSettings, draft: PaymentMethodSettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean, needsApproval = false) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval });
  };

  push("Card Networks · Visa", saved.cardNetworks.visa, draft.cardNetworks.visa, true);
  push("Card Networks · Mastercard", saved.cardNetworks.mastercard, draft.cardNetworks.mastercard, true);
  push("Card Networks · JCB", saved.cardNetworks.jcb, draft.cardNetworks.jcb, true);
  push("Card Types · Credit cards enabled", saved.creditCards, draft.creditCards);
  push("Card Types · Debit cards enabled", saved.debitCards, draft.debitCards);
  push("Security · Card verification required", saved.cardVerification, draft.cardVerification);
  push("Card Management · Multiple cards allowed", saved.multipleCards, draft.multipleCards);
  push("Card Management · Backup card enabled", saved.backupCard, draft.backupCard);

  return changes;
}

const noop = () => {};

/**
 * Payment Methods editor.
 * Draft edits stay local until Save; confirmed settings are written to localStorage until an API exists.
 */
export function PaymentMethodsView() {
  const [saved, setSaved] = useState<PaymentMethodSettings>(DEFAULT_PAYMENT_METHOD_SETTINGS);
  const [draft, setDraft] = useState<PaymentMethodSettings>(DEFAULT_PAYMENT_METHOD_SETTINGS);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  // localStorage only exists in the browser, so the saved settings load after the first render.
  useEffect(() => {
    const loaded = loadPaymentMethodSettings();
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

  function patch(partial: Partial<PaymentMethodSettings>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function patchNetwork(network: CardNetwork, value: boolean) {
    setDraft((prev) => ({ ...prev, cardNetworks: { ...prev.cardNetworks, [network]: value } }));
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
      setToast("Sent to Management approval. Current settings stay active.");
      return;
    }
    savePaymentMethodSettings(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("Payment method settings saved.");
  }

  const networkRows: RuleRow[] = [
    toggleRow({
      id: "visa",
      label: "Visa",
      description: "Credit and debit cards.",
      value: draft.cardNetworks.visa,
      lock: "Management approval",
      onChange: (v) => patchNetwork("visa", v),
    }),
    toggleRow({
      id: "mastercard",
      label: "Mastercard",
      description: "Credit and debit cards.",
      value: draft.cardNetworks.mastercard,
      lock: "Management approval",
      onChange: (v) => patchNetwork("mastercard", v),
    }),
    toggleRow({
      id: "jcb",
      label: "JCB",
      description: "Credit cards.",
      value: draft.cardNetworks.jcb,
      lock: "Management approval",
      onChange: (v) => patchNetwork("jcb", v),
    }),
  ];

  const cardTypeRows: RuleRow[] = [
    toggleRow({
      id: "credit",
      label: "Credit cards enabled",
      description: "Recommended: highest recurring success rate.",
      value: draft.creditCards,
      onChange: (creditCards) => patch({ creditCards }),
    }),
    toggleRow({
      id: "debit",
      label: "Debit cards enabled",
      description: "Card must allow card-on-file recurring charges.",
      value: draft.debitCards,
      onChange: (debitCards) => patch({ debitCards }),
    }),
  ];

  const securityRows: RuleRow[] = [
    toggleRow({
      id: "tokenization",
      label: "Tokenization required",
      description:
        "The gateway stores the card; FTL keeps a token and the last four digits. Required for PCI DSS.",
      value: true,
      lock: "Always on",
      disabled: true,
      onChange: noop,
    }),
    toggleRow({
      id: "verification",
      label: "Card verification required",
      description: "Rp0 authorization when a card is added (Rp1.000 voided if Rp0 is unsupported).",
      value: draft.cardVerification,
      onChange: (cardVerification) => patch({ cardVerification }),
    }),
    selectRow({
      id: "3ds",
      label: "3DS authentication",
      description: "Member authenticates with their bank in the app.",
      value: "First payment and card changes",
      options: [{ value: "First payment and card changes", label: "First payment and card changes" }],
      disabled: true,
      onChange: noop,
    }),
  ];

  const managementRows: RuleRow[] = [
    toggleRow({
      id: "multiple",
      label: "Multiple cards allowed",
      description: "Members can save up to 2 cards.",
      value: draft.multipleCards,
      onChange: (multipleCards) => patch({ multipleCards }),
    }),
    toggleRow({
      id: "backup",
      label: "Backup card enabled",
      description: "Charged only after the primary card fails a retry.",
      value: draft.backupCard,
      onChange: (backupCard) => patch({ backupCard }),
    }),
    selectRow({
      id: "expiry",
      label: "Card expiry reminder",
      description: "Push and email before the saved card expires.",
      value: "30 and 7 days before",
      options: [{ value: "30 and 7 days before", label: "30 and 7 days before" }],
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
        aria-label="Payment gateway"
        className="flex flex-col gap-3.5 rounded-xl border border-line bg-white px-[22px] py-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="m-0 text-base font-bold">Payment gateway</h2>
            <span className="text-[13px] text-slate">Production</span>
          </div>
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-success-bg px-2.5 text-xs font-semibold text-success">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            Connected
          </span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3">
          {[
            ["Merchant ID", "••••8812"],
            ["Last webhook", "2 min ago"],
            ["Webhook delivery (24 h)", "99,8%"],
            ["Supported networks", "Visa · Mastercard · JCB"],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5 rounded-[10px] bg-canvas px-3.5 py-3">
              <span className="text-xs text-slate">{label}</span>
              <span className="text-[15px] font-bold">{value}</span>
            </div>
          ))}
        </div>
        <Link href="/system-settings" className="self-start text-[13px] font-semibold no-underline hover:underline">
          Connection settings in System Settings
        </Link>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        <RuleSection
          title="Card Networks"
          description="Networks members can add in the Stride App."
          rows={networkRows}
        />
        <RuleSection title="Card Types" description="" rows={cardTypeRows} />
        <RuleSection
          title="Security"
          description="Card data never touches FTL servers."
          rows={securityRows}
        />
        <RuleSection title="Card Management" description="" rows={managementRows} />
      </div>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="payment-methods"
          title="Save payment method changes?"
          note="Applies when members add or change a card. Cards already saved keep working unless their network is turned off."
          approvalNote={
            <>
              Turning a card network on or off needs <strong>Management approval</strong>.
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  loadConfiguredPriceProtectionAction,
  loadPendingPriceProtectionApprovalAction,
  submitPriceProtectionApprovalAction,
} from "../approvalActions";
import {
  DEFAULT_PRICE_PROTECTION_SETTINGS,
  loadPriceProtectionSettings,
  loadPriceProtectionTableId,
  PRICE_PROTECTION_DURATION_MONTHS,
  savePriceProtectionSettings,
  savePriceProtectionTableId,
  type PriceProtectionSettings,
} from "../rules";

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: PriceProtectionSettings, b: PriceProtectionSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings, for the save dialog. */
function buildChanges(saved: PriceProtectionSettings, draft: PriceProtectionSettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval: true });
  };

  push("Protection Rules · Enable price protection", saved.protectionEnabled, draft.protectionEnabled);
  push(
    "Admin Overrides · Allow protection extension requests",
    saved.extensionRequests,
    draft.extensionRequests,
  );
  push(
    "Admin Overrides · Allow monthly price override requests",
    saved.priceOverrideRequests,
    draft.priceOverrideRequests,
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
 * Saves submit Approvals against param_recurring_price_protection.
 */
export function PriceProtectionView() {
  const router = useRouter();
  const [saved, setSaved] = useState<PriceProtectionSettings>(DEFAULT_PRICE_PROTECTION_SETTINGS);
  const [draft, setDraft] = useState<PriceProtectionSettings>(DEFAULT_PRICE_PROTECTION_SETTINGS);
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
    const pending = await loadPendingPriceProtectionApprovalAction();
    if (!pending.ok) {
      setPendingApproval(null);
      return;
    }
    if (pending.tableId) {
      savePriceProtectionTableId(pending.tableId);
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
      const local = loadPriceProtectionSettings();
      const localTableId = loadPriceProtectionTableId();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(local);
      setDraft(local);
      setTableId(localTableId);

      const configured = await loadConfiguredPriceProtectionAction(localTableId ?? undefined);
      if (configured.ok && configured.found) {
        setSaved(configured.settings);
        setDraft(configured.settings);
        setTableId(configured.tableId);
        savePriceProtectionSettings(configured.settings);
        savePriceProtectionTableId(configured.tableId);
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

  function patch(partial: Partial<PriceProtectionSettings>) {
    if (lockedByPending) return;
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  async function confirmSave() {
    if (saving) return;

    setSaving(true);
    const result = await submitPriceProtectionApprovalAction(saved, draft, {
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
        ? "Price Protection already has a pending approval. Open Approvals to review it."
        : result.mode === "insert"
          ? "Sent to Approvals (insert). Current rules stay active."
          : "Sent to Approvals. Current rules stay active.",
      tone: result.alreadyPending ? "warning" : "success",
    });
  }

  const protectionRows: RuleRow[] = [
    toggleRow({
      id: "enabled",
      label: "Enable price protection",
      description: "AutoPay members keep their agreed monthly price.",
      value: draft.protectionEnabled,
      onChange: (protectionEnabled) => patch({ protectionEnabled }),
    }),
    selectRow({
      id: "duration",
      label: "Protection duration",
      description: `Price held for ${PRICE_PROTECTION_DURATION_MONTHS} months. Separate from the 4-month minimum commitment.`,
      value: String(PRICE_PROTECTION_DURATION_MONTHS),
      options: [
        {
          value: String(PRICE_PROTECTION_DURATION_MONTHS),
          label: `${PRICE_PROTECTION_DURATION_MONTHS} months`,
        },
      ],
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

  const adminRows: RuleRow[] = [
    toggleRow({
      id: "extension",
      label: "Allow protection extension requests",
      description: "Management can request extra months for a member.",
      value: draft.extensionRequests,
      onChange: (extensionRequests) => patch({ extensionRequests }),
    }),
    toggleRow({
      id: "override",
      label: "Allow monthly price override requests",
      description: "Individual price changes for one member.",
      value: draft.priceOverrideRequests,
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
            <strong>Waiting in Approvals.</strong> Price protection changes are pending. Current rules stay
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
            <span className="text-xl font-extrabold">{PRICE_PROTECTION_DURATION_MONTHS} months</span>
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

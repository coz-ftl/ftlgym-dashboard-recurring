"use client";

import { useEffect, useMemo, useState } from "react";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { RuleSection, selectRow, toggleRow, type RuleRow } from "@/features/recovery/components/rules/RuleSection";
import { SaveRulesModal, type RuleChange } from "@/features/recovery/components/rules/SaveRulesModal";
import {
  DEFAULT_SYSTEM_SETTINGS,
  loadSystemSettings,
  saveSystemSettings,
  type SystemSettings,
} from "../rules";

type Tone = "success" | "info" | "warning" | "danger" | "neutral";

const TONE_STYLE: Record<Tone, string> = {
  success: "bg-success-bg text-success",
  info: "bg-info-bg text-info",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  neutral: "bg-neutral-bg text-neutral",
};

function StatusPill({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${TONE_STYLE[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

const onOff = (value: boolean) => (value ? "On" : "Off");

function sameSettings(a: SystemSettings, b: SystemSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Diff between saved and draft settings. Receipt access needs Management approval. */
function buildChanges(saved: SystemSettings, draft: SystemSettings): RuleChange[] {
  const changes: RuleChange[] = [];
  const push = (label: string, from: boolean, to: boolean, needsApproval: boolean) => {
    if (from !== to) changes.push({ label, from: onOff(from), to: onOff(to), needsApproval });
  };

  push("Webhooks · Retry failed webhook deliveries", saved.webhookRetry, draft.webhookRetry, false);
  push("Webhooks · Alert IT below 98% delivery", saved.webhookDeliveryAlert, draft.webhookDeliveryAlert, false);
  push("Retry Queue · Auto-pause queue when the gateway is down", saved.queueAutoPause, draft.queueAutoPause, false);
  push(
    "Membership Sync · Grant access from receipt while sync is pending",
    saved.receiptAccess,
    draft.receiptAccess,
    true,
  );

  return changes;
}

/** Fixed values are shown for reference and cannot be changed in this release. */
const fixed = (value: string) => [{ value, label: value }];

const webhookRows = (draft: SystemSettings, patch: (p: Partial<SystemSettings>) => void): RuleRow[] => [
  toggleRow({
    id: "webhook-retry",
    label: "Retry failed webhook deliveries",
    description: "Up to 5 times with backoff.",
    value: draft.webhookRetry,
    onChange: (webhookRetry) => patch({ webhookRetry }),
  }),
  selectRow({
    id: "webhook-idempotency",
    label: "Idempotency window",
    description: "Duplicate events inside this window are ignored.",
    value: "72 hours",
    options: fixed("72 hours"),
    disabled: true,
    onChange: () => {},
  }),
  toggleRow({
    id: "webhook-alert",
    label: "Alert IT below 98% delivery",
    description: "Email and Slack alert to the on-call admin.",
    value: draft.webhookDeliveryAlert,
    onChange: (webhookDeliveryAlert) => patch({ webhookDeliveryAlert }),
  }),
];

const retryRows = (draft: SystemSettings, patch: (p: Partial<SystemSettings>) => void): RuleRow[] => [
  selectRow({
    id: "queue-throughput",
    label: "Throughput limit",
    description: "Protects the gateway during the daily run.",
    value: "50 charges per minute",
    options: fixed("50 charges per minute"),
    disabled: true,
    onChange: () => {},
  }),
  toggleRow({
    id: "queue-autopause",
    label: "Auto-pause queue when the gateway is down",
    description: "Resumes automatically. Grace deadlines extend by the outage length.",
    value: draft.queueAutoPause,
    onChange: (queueAutoPause) => patch({ queueAutoPause }),
  }),
];

const syncRows = (draft: SystemSettings, patch: (p: Partial<SystemSettings>) => void): RuleRow[] => [
  selectRow({
    id: "sync-interval",
    label: "Sync interval",
    description: "Membership status and access rights.",
    value: "Every 5 minutes",
    options: fixed("Every 5 minutes"),
    disabled: true,
    onChange: () => {},
  }),
  toggleRow({
    id: "sync-receipt-access",
    label: "Grant access from receipt while sync is pending",
    description: "Member can enter with the payment receipt QR.",
    value: draft.receiptAccess,
    lock: "Management approval",
    onChange: (receiptAccess) => patch({ receiptAccess }),
  }),
];

/** Health cards, from the design's sample data. Read-only. */
const HEALTH: { name: string; tone: Tone; status: string; detail: string }[] = [
  { name: "Payment Gateway", tone: "success", status: "Healthy", detail: "Latency 420 ms · checked 1 min ago" },
  { name: "GymMaster Integration", tone: "warning", status: "Sync Lag", detail: "Status sync 4 min behind · 3 activations pending" },
  { name: "Webhook Monitoring", tone: "success", status: "Healthy", detail: "99,8% delivered (24 h) · 3 duplicates ignored" },
  { name: "Membership Synchronization", tone: "success", status: "Healthy", detail: "Last full sync 02:30 · 0 conflicts" },
  { name: "Retry Queue", tone: "success", status: "Healthy", detail: "12 queued · next run 09:00" },
  { name: "Error Logs", tone: "warning", status: "Warning", detail: "5 errors in the last 24 h" },
];

/** Credentials are masked. Rotation is not connected yet. */
const CREDENTIALS = [
  { name: "Gateway API key", detail: "Last rotated 1 Mar 2027", masked: "sk_live_••••••••3f9a" },
  { name: "Webhook signing secret", detail: "Last rotated 21 May 2027", masked: "whsec_••••••••a71c" },
  { name: "GymMaster API token", detail: "Last rotated 15 Feb 2027", masked: "gm_••••••••d02e" },
];

/** Sample error log from the design. Read-only. */
const ERROR_LOG: { time: string; source: string; code: string; message: string; tone: Tone; status: string }[] = [
  {
    time: "24 May 09:00",
    source: "Retry Queue",
    code: "CARD_DECLINED",
    message: "Retry for SUB-AP-000782 declined (insufficient funds)",
    tone: "info",
    status: "Info",
  },
  {
    time: "24 May 02:07",
    source: "GymMaster",
    code: "SYNC_TIMEOUT",
    message: "Activation for SUB-AP-001120 timed out; auto-retry queued",
    tone: "warning",
    status: "Warning",
  },
  {
    time: "24 May 02:07",
    source: "Webhooks",
    code: "DUPLICATE_EVENT",
    message: "payment.succeeded for GW-91A2DA received twice; second ignored",
    tone: "info",
    status: "Info",
  },
  {
    time: "23 May 22:14",
    source: "Gateway",
    code: "HTTP_503",
    message: "Gateway unavailable for 3 min; queue paused and resumed",
    tone: "warning",
    status: "Warning",
  },
  {
    time: "23 May 16:40",
    source: "Refunds",
    code: "PARTIAL_MATCH",
    message: "Refund GW-8FF0B2 matched after manual review",
    tone: "info",
    status: "Info",
  },
];

/**
 * System Settings editor.
 * Draft switches stay local until Save; saved settings are written to localStorage until an API exists.
 */
export function SystemSettingsView() {
  const [saved, setSaved] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [draft, setDraft] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  // localStorage only exists in the browser, so the saved settings load after the first render.
  useEffect(() => {
    const loaded = loadSystemSettings();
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

  function patch(partial: Partial<SystemSettings>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function discard() {
    setDraft(saved);
  }

  function confirmSave() {
    if (changes.some((c) => c.needsApproval)) {
      // Prototype: the approval path clears the draft and leaves the saved settings active.
      setDraft(saved);
      setModalOpen(false);
      setReason("");
      setToast("Sent to Management approval. Current settings stay active.");
      return;
    }
    saveSystemSettings(draft);
    setSaved(draft);
    setModalOpen(false);
    setReason("");
    setToast("System settings saved.");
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

      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
        {HEALTH.map((item) => (
          <div key={item.name} className="flex flex-col gap-2 rounded-xl border border-line bg-white px-[18px] py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{item.name}</span>
              <StatusPill tone={item.tone}>{item.status}</StatusPill>
            </div>
            <span className="text-xs leading-[17px] text-slate">{item.detail}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <section
          aria-label="Credentials"
          className="flex min-w-0 flex-[1_1_420px] flex-col rounded-xl border border-line bg-white px-[22px] py-5"
        >
          <div className="flex justify-between gap-2 pb-2">
            <h2 className="m-0 text-base font-bold">Credentials</h2>
            <span className="text-xs text-slate">Rotation needs Director approval</span>
          </div>
          {CREDENTIALS.map((credential) => (
            <div
              key={credential.name}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line-soft py-3"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{credential.name}</span>
                <span className="text-xs text-slate">{credential.detail}</span>
              </div>
              <code className="rounded-md bg-neutral-bg px-2.5 py-1.5 font-mono text-[13px] text-heading">
                {credential.masked}
              </code>
              <button
                type="button"
                disabled
                title="Rotation needs the credentials API"
                className="h-9 rounded-lg border border-field-border bg-white px-3.5 text-[13px] font-semibold text-heading disabled:cursor-default disabled:opacity-45"
              >
                Rotate
              </button>
            </div>
          ))}
        </section>

        <section
          aria-label="Emergency billing pause"
          className="flex min-w-0 flex-[1_1_380px] flex-col gap-3 rounded-xl border border-[#f4b5af] bg-white px-[22px] py-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 text-base font-bold text-danger">Emergency Billing Pause</h2>
            <StatusPill tone="success">Active</StatusPill>
          </div>
          <p className="m-0 text-[13px] leading-5 text-heading">
            Stops every scheduled charge and retry across all clubs. Use only for a gateway incident or a billing error.
          </p>
          <button
            type="button"
            disabled
            title="Emergency pause needs the billing API"
            className="h-10 self-start rounded-lg border-0 bg-danger px-4 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-45"
          >
            Pause all billing
          </button>
          <span className="text-xs text-slate">Connect the billing API to enable the emergency pause.</span>
        </section>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        <RuleSection
          title="Webhooks"
          description="Gateway events that update subscriptions."
          rows={webhookRows(draft, patch)}
        />
        <RuleSection title="Retry Queue" description="Automatic payment retries." rows={retryRows(draft, patch)} />
        <RuleSection
          title="Membership Sync"
          description="Horizon ↔ GymMaster."
          rows={syncRows(draft, patch)}
        />
      </div>

      <section
        aria-label="Error logs"
        className="overflow-hidden rounded-xl border border-line bg-white"
      >
        <div className="px-5 py-4">
          <h2 className="m-0 text-base font-bold">Error logs · last 24 hours</h2>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            {ERROR_LOG.map((entry) => (
              <div
                key={`${entry.time}-${entry.code}`}
                className="grid grid-cols-[120px_140px_150px_minmax(0,1fr)_110px] items-center gap-3 border-t border-line-soft px-5 py-2.5 text-[13px]"
              >
                <span className="tabular-nums text-slate">{entry.time}</span>
                <span className="font-semibold">{entry.source}</span>
                <code className="font-mono text-xs text-heading">{entry.code}</code>
                <span className="text-heading">{entry.message}</span>
                <span>
                  <StatusPill tone={entry.tone}>{entry.status}</StatusPill>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {modalOpen && (
        <SaveRulesModal
          idPrefix="system-settings"
          title="Save system setting changes?"
          note="Applies immediately to new billing runs and webhook events."
          approvalNote={
            <>
              Granting access before sync completes needs <strong>Management approval</strong>.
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

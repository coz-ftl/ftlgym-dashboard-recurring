"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import { Toggle } from "@/features/recovery/components/rules/Toggle";
import {
  loadConfiguredMembershipPlansAction,
  loadPendingMembershipPlanApprovalsAction,
  submitMembershipPlanInsertApprovalsAction,
  submitMembershipPlanUpdateApprovalAction,
} from "../actions";
import {
  isProtectionDuration,
  mergePlansWithPendingApprovals,
  planFromRegistry,
  saveConfiguredPlans,
} from "../storage";
import type {
  MembershipPlan,
  PlanFilters,
  PlanStatus,
  RegistryPlan,
} from "../types";
import { AddPlanModal } from "./AddPlanModal";

const STATUS_STYLE: Record<PlanStatus, string> = {
  Active: "bg-success-bg text-success",
  Scheduled: "bg-info-bg text-info",
  "Pending Approval": "bg-warning-bg text-warning",
  Inactive: "bg-neutral-bg text-neutral",
  Draft: "bg-neutral-bg text-neutral",
};

const inputClass =
  "h-10 w-full rounded-lg border border-field-border bg-white px-3 text-sm text-ink box-border";
/** Read-only registry fields — disabled inputs with the locked Monthly price look. */
const lockedClass = `${inputClass} bg-neutral-bg text-neutral disabled:cursor-default`;

function StatusPill({ status }: { status: PlanStatus }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function samePlan(a: MembershipPlan, b: MembershipPlan): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function defaultFilters(): PlanFilters {
  return { query: "", type: "all", status: "all", protection: "all" };
}

/**
 * Membership Plans editor.
 * Plan details are view-only from the registry. Only AutoPay / price protection are editable.
 */
export function MembershipPlansView() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [ready, setReady] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MembershipPlan | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [filters, setFilters] = useState<PlanFilters>(defaultFilters);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState("");
  const [toast, setToast] = useState<{ message: string; tone?: "success" | "error" | "warning" } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [, startSync] = useTransition();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  function flash(message: string, tone: "success" | "error" | "warning" = "success") {
    setToast({ message, tone });
  }

  /**
   * Load approved plans from /membership-plans/configured, then overlay
   * pending Membership Plan approvals.
   */
  function syncFromApprovalsApi(options?: { selectFirst?: boolean; quiet?: boolean }) {
    startSync(async () => {
      const [configured, pending] = await Promise.all([
        loadConfiguredMembershipPlansAction(),
        loadPendingMembershipPlanApprovalsAction(),
      ]);
      const merged = mergePlansWithPendingApprovals(configured.plans, pending.plans);
      setPlans(merged);
      saveConfiguredPlans(merged);
      setReady(true);

      if (!options?.quiet) {
        if (!configured.ok) flash(configured.message, "error");
        else if (!pending.ok) flash(pending.message, "warning");
      } else if (!configured.ok) {
        flash(configured.message, "error");
      }

      if (options?.selectFirst !== false) {
        const preferred =
          merged.find((p) => p.packageId === selectedPackageId) ?? merged[0] ?? null;
        if (preferred) {
          setSelectedPackageId(preferred.packageId);
          setDraft({ ...preferred });
          setIsNew(false);
        } else {
          setSelectedPackageId(null);
          setDraft(null);
        }
      }
    });
  }

  useEffect(() => {
    syncFromApprovalsApi({ selectFirst: true, quiet: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = plans.find((p) => p.packageId === selectedPackageId) ?? null;
  const current = draft;

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return plans.filter((plan) => {
      if (filters.type !== "all" && plan.type !== filters.type) return false;
      if (filters.status !== "all" && plan.status !== filters.status) return false;
      if (filters.protection === "on" && !plan.protectionEnabled) return false;
      if (filters.protection === "off" && plan.protectionEnabled) return false;
      if (!q) return true;
      return [plan.name, plan.code, plan.packageId].join(" ").toLowerCase().includes(q);
    });
  }, [plans, filters]);

  const dirty =
    ready &&
    !!current &&
    (isNew || (selected !== null && !samePlan(selected, current)));

  const needsApproval =
    !!current &&
    (isNew ||
      (!!selected &&
        (selected.autopayEnabled !== current.autopayEnabled ||
          selected.protectionEnabled !== current.protectionEnabled ||
          selected.protectionDuration !== current.protectionDuration)));

  function persist(next: MembershipPlan[]) {
    setPlans(next);
    saveConfiguredPlans(next);
  }

  function selectPlan(packageId: string) {
    const plan = plans.find((p) => p.packageId === packageId);
    if (!plan) return;
    setSelectedPackageId(packageId);
    setDraft({ ...plan });
    setIsNew(false);
    setDeactivateOpen(false);
  }

  function patch(partial: Partial<MembershipPlan>) {
    setDraft((prev) => (prev ? { ...prev, ...partial } : prev));
  }

  async function addFromRegistry(registryPlans: RegistryPlan[]) {
    const existing = new Set(plans.map((p) => p.packageId));
    const candidates = registryPlans
      .filter((p) => !existing.has(p.packageId))
      .map((p) =>
        planFromRegistry(p, {
          status: "Pending Approval",
          note: "Awaiting approval",
        }),
      );
    if (candidates.length === 0) {
      setPickerOpen(false);
      flash("No new packages to add.", "warning");
      return;
    }

    const result = await submitMembershipPlanInsertApprovalsAction(candidates);
    const submitted = result.submitted;

    if (submitted.length > 0) {
      setPickerOpen(false);
      setIsNew(false);
      // Re-read pending from Approvals so counts match the API (and approvalId is set).
      syncFromApprovalsApi({ selectFirst: true, quiet: true });
    }

    if (!result.ok) {
      const partial =
        submitted.length > 0
          ? ` ${submitted.length} plan${submitted.length === 1 ? "" : "s"} saved before the error.`
          : "";
      flash(`${result.message}${partial}`, "error");
      return;
    }

    if (result.alreadyPending === submitted.length) {
      flash(
        submitted.length === 1
          ? "This plan is already waiting in Approvals."
          : `${submitted.length} plans are already waiting in Approvals.`,
        "warning",
      );
      return;
    }

    if (result.alreadyPending > 0) {
      flash(
        `${submitted.length} plan${submitted.length === 1 ? "" : "s"} ready — ${result.alreadyPending} were already pending approval.`,
        "warning",
      );
      return;
    }

    flash(
      submitted.length === 1
        ? "1 plan submitted for approval."
        : `${submitted.length} plans submitted for approval.`,
    );
  }

  function cancelEdit() {
    if (isNew) {
      if (plans[0]) selectPlan(plans[0].packageId);
      else {
        setDraft(null);
        setSelectedPackageId(null);
        setIsNew(false);
      }
      return;
    }
    if (selected) setDraft({ ...selected });
  }

  async function save() {
    if (!current || saving) return;
    if (!current.name.trim() || !current.code.trim()) {
      flash("Add a plan name and code first.", "warning");
      return;
    }

    if (isNew) {
      const saved: MembershipPlan = {
        ...current,
        code: current.code.trim().toUpperCase(),
        status: "Pending Approval",
        note: "Awaiting approval",
      };
      const next = [saved, ...plans.filter((p) => p.packageId !== saved.packageId)];
      persist(next);
      setSelectedPackageId(saved.packageId);
      setDraft({ ...saved });
      setIsNew(false);
      flash("New plan submitted for approval.");
      return;
    }

    if (!selected) return;

    if (needsApproval) {
      setSaving(true);
      const result = await submitMembershipPlanUpdateApprovalAction(
        selected,
        current,
        "AutoPay / price protection change",
      );
      setSaving(false);

      if (!result.ok) {
        flash(result.message, "error");
        return;
      }

      // Re-load configured + pending so the update shows with approvalId.
      syncFromApprovalsApi({ selectFirst: true, quiet: true });
      flash(
        result.alreadyPending
          ? "This plan already has a pending approval. Open Approvals to review it."
          : "Sent to Approvals. Current settings stay live until approved.",
        result.alreadyPending ? "warning" : "success",
      );
      return;
    }

    const saved = { ...current, note: "" };
    persist(plans.map((p) => (p.packageId === selected.packageId ? saved : p)));
    setDraft({ ...saved });
    flash("Changes saved and logged in the Audit Log.");
  }

  function confirmDeactivate() {
    if (!selected || !current || !deactivateReason.trim()) return;
    const saved: MembershipPlan = {
      ...current,
      status: "Inactive",
      note: "Closed to new sign-ups",
    };
    persist(plans.map((p) => (p.packageId === selected.packageId ? saved : p)));
    setDraft({ ...saved });
    setDeactivateOpen(false);
    setDeactivateReason("");
    flash("Plan deactivated. Existing AutoPay members are not affected.");
  }

  const panelStatus: PlanStatus = isNew ? "Draft" : (current?.status ?? "Draft");
  const pendingInApprovals =
    !!current && current.status === "Pending Approval" && Boolean(current.approvalId);
  const canDeactivate =
    !isNew && !!selected && selected.status !== "Inactive" && !pendingInApprovals;

  return (
    <div className="relative flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled
          title="Export needs the export API"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading disabled:cursor-default disabled:opacity-45"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
          Export
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add Plan
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative max-w-[320px] min-w-[240px] flex-[1_1_240px]">
          <span className="sr-only">Search plans</span>
          <svg
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder="Search plan name or code"
            className="h-10 w-full rounded-lg border border-field-border bg-white pr-3 pl-[34px] text-sm"
          />
        </label>
        <select
          aria-label="Membership type"
          value={filters.type}
          onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value as PlanFilters["type"] }))}
          className="h-10 rounded-lg border border-field-border bg-white px-2.5 text-[13px]"
        >
          <option value="all">All types</option>
          <option value="Blue">Blue</option>
          <option value="Ultra">Ultra</option>
        </select>
        <select
          aria-label="Status"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as PlanFilters["status"] }))}
          className="h-10 rounded-lg border border-field-border bg-white px-2.5 text-[13px]"
        >
          <option value="all">All statuses</option>
          <option value="Active">Active</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select
          aria-label="Price protection"
          value={filters.protection}
          onChange={(e) =>
            setFilters((f) => ({ ...f, protection: e.target.value as PlanFilters["protection"] }))
          }
          className="h-10 rounded-lg border border-field-border bg-white px-2.5 text-[13px]"
        >
          <option value="all">Protection: Any</option>
          <option value="on">Protection: On</option>
          <option value="off">Protection: Off</option>
        </select>
        <span className="ml-auto text-[13px] text-slate">
          {filtered.length} plan{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section
          aria-label="Plan list"
          className="min-w-0 overflow-hidden rounded-xl border border-line bg-white"
        >
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid min-h-10 grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1.5fr)_36px] items-center gap-3 bg-field-bg px-4 text-xs font-semibold text-slate">
                <span>Plan</span>
                <span>Type</span>
                <span className="text-right">Monthly price</span>
                <span>Protection</span>
                <span>Status</span>
                <span />
              </div>

              {!ready && (
                <p className="border-t border-line-soft px-4 py-8 text-center text-sm text-slate">Loading…</p>
              )}

              {ready && filtered.length === 0 && (
                <p className="border-t border-line-soft px-4 py-8 text-center text-sm text-slate">
                  No AutoPay plans yet. Use Add Plan to register one from the database.
                </p>
              )}

              {filtered.map((plan) => {
                const active = !isNew && plan.packageId === selectedPackageId;
                return (
                  <div
                    key={plan.packageId}
                    className={`grid grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1.5fr)_36px] items-center gap-3 border-t border-line-soft px-4 py-3.5 ${
                      active ? "bg-blue-50" : "bg-white"
                    }`}
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => selectPlan(plan.packageId)}
                        className="cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-bold text-ink"
                      >
                        {plan.name}
                      </button>
                      <span className="text-xs text-slate tabular-nums">{plan.code}</span>
                      {plan.note && <span className="text-xs text-warning">{plan.note}</span>}
                    </div>
                    <span className="text-[13px] text-heading">{plan.type}</span>
                    <span className="text-right text-[13px] font-bold tabular-nums">
                      {formatRupiah(plan.price)}
                    </span>
                    <span className="text-[13px] text-heading">
                      {plan.protectionEnabled ? `${plan.protectionDuration} mo` : "Off"}
                    </span>
                    <span>
                      <StatusPill status={plan.status} />
                    </span>
                    <button
                      type="button"
                      aria-label={`Edit ${plan.name}`}
                      onClick={() => selectPlan(plan.packageId)}
                      className="flex size-9 items-center justify-center rounded-lg border border-field-border bg-white text-heading"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="border-t border-line bg-field-bg px-4 py-3">
            <span className="text-xs leading-[18px] text-slate">
              Plan details come from the membership package registry. Only AutoPay and price protection are
              set here.
            </span>
          </div>
        </section>

        <aside
          aria-label="Plan editor"
          className="flex min-w-0 flex-col rounded-xl border border-line bg-white xl:sticky xl:top-20"
        >
          {!current ? (
            <div className="flex flex-col gap-2 p-5">
              <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">Plan editor</span>
              <p className="m-0 text-sm text-slate">
                Select a plan from the list, or add one from the membership-plans registry.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-[18px]">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">
                    {isNew ? "New plan" : "Edit plan"}
                  </span>
                  <h2 className="m-0 text-lg leading-[26px] font-bold">
                    {isNew ? current.name || "Untitled plan" : selected?.name || current.name}
                  </h2>
                </div>
                <StatusPill status={panelStatus} />
              </div>

              <div className="flex flex-col gap-[22px] p-5">
                <section className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">Plan details</span>
                    <span className="text-[11px] font-semibold text-slate">View only · from registry</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <label htmlFor="pl-name" className="text-[13px] font-semibold text-heading">
                        Plan name
                      </label>
                      <input id="pl-name" value={current.name} disabled readOnly className={lockedClass} />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <label htmlFor="pl-code" className="text-[13px] font-semibold text-heading">
                        Plan code
                      </label>
                      <input
                        id="pl-code"
                        value={current.code}
                        disabled
                        readOnly
                        className={`${lockedClass} uppercase tabular-nums`}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="pl-type" className="text-[13px] font-semibold text-heading">
                      Membership type
                    </label>
                    <select id="pl-type" value={current.type} disabled className={lockedClass}>
                      <option value="Blue">Blue</option>
                      <option value="Ultra">Ultra</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="pl-price" className="text-[13px] font-semibold text-heading">
                      Monthly price
                    </label>
                    <input
                      id="pl-price"
                      value={formatRupiah(current.price)}
                      disabled
                      readOnly
                      className={`${lockedClass} font-bold tabular-nums`}
                    />
                  </div>
                  <p className="m-0 text-xs text-slate">
                    Package ID <span className="tabular-nums">{current.packageId}</span> · not editable on this
                    page
                  </p>
                </section>

                <section className="flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-[0.06em] text-slate uppercase">
                      AutoPay & price protection
                    </span>
                    <span className="inline-flex h-[22px] items-center gap-1 rounded-md bg-neutral-bg px-2 text-[11px] font-bold text-heading">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                      Requires approval
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold">AutoPay enabled</span>
                      <span className="text-xs leading-4 text-slate">
                        Sold with automatic monthly payment in the Stride App.
                      </span>
                    </div>
                    <Toggle
                      label="AutoPay enabled"
                      pressed={current.autopayEnabled}
                      onChange={(autopayEnabled) => {
                        if (!pendingInApprovals) patch({ autopayEnabled });
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold">Price protection enabled</span>
                      <span className="text-xs leading-4 text-slate">
                        Holds the member’s monthly price while AutoPay stays on.
                      </span>
                    </div>
                    <Toggle
                      label="Price protection enabled"
                      pressed={current.protectionEnabled}
                      onChange={(protectionEnabled) => {
                        if (!pendingInApprovals) patch({ protectionEnabled });
                      }}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="pl-dur" className="text-[13px] font-semibold text-heading">
                        Protection duration
                      </label>
                      <span className="inline-flex h-[22px] items-center rounded-md border border-dashed border-slate px-2 text-[11px] font-bold text-heading">
                        A6 · Needs business approval
                      </span>
                    </div>
                    <select
                      id="pl-dur"
                      value={current.protectionDuration}
                      disabled={!current.protectionEnabled || pendingInApprovals}
                      onChange={(e) => {
                        if (isProtectionDuration(e.target.value)) {
                          patch({ protectionDuration: Number(e.target.value) as 12 | 24 | 36 });
                        }
                      }}
                      className={`${inputClass} disabled:bg-neutral-bg disabled:text-neutral`}
                    >
                      <option value={12}>12 months</option>
                      <option value={24}>24 months</option>
                      <option value={36}>36 months</option>
                    </select>
                    <span className="text-xs leading-4 text-slate">
                      Price held while AutoPay stays on. Separate from the 4-month minimum commitment.
                    </span>
                  </div>
                  {pendingInApprovals ? (
                    <div
                      role="note"
                      className="flex flex-col gap-2 rounded-[10px] bg-warning-bg px-3 py-3 text-[13px] leading-5 text-warning"
                    >
                      <span>
                        <strong>Waiting in Approvals.</strong> This plan is loaded from the pending
                        approvals API. Review or decide it there.
                      </span>
                      <Link
                        href={`/approvals?focus=${encodeURIComponent(current.approvalId!)}`}
                        className="inline-flex h-9 w-fit items-center rounded-lg border border-warning/40 bg-white px-3 text-[13px] font-semibold text-heading no-underline hover:bg-field-bg"
                      >
                        Review in Approvals
                      </Link>
                    </div>
                  ) : (
                    needsApproval && (
                      <div
                        role="note"
                        className="flex gap-2.5 rounded-[10px] bg-warning-bg px-3 py-3 text-[13px] leading-5 text-warning"
                      >
                        <svg className="mt-0.5 flex-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <rect x="4" y="11" width="16" height="10" rx="2" />
                          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                        </svg>
                        <span>
                          <strong>Goes to Approvals.</strong>{" "}
                          {isNew
                            ? "New plans go live only after approval."
                            : "AutoPay / protection changes apply after approval."}
                        </span>
                      </div>
                    )
                  )}
                </section>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line px-5 py-4">
                {canDeactivate && (
                  <button
                    type="button"
                    onClick={() => setDeactivateOpen(true)}
                    className="h-10 rounded-lg border border-[#f4b5af] bg-white px-3.5 text-sm font-semibold text-danger"
                  >
                    Deactivate
                  </button>
                )}
                <div className="ml-auto flex gap-2">
                  {pendingInApprovals ? (
                    <Link
                      href={`/approvals?focus=${encodeURIComponent(current.approvalId!)}`}
                      className="inline-flex h-10 items-center rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white no-underline hover:opacity-95"
                    >
                      Open Approvals
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={saving || (!dirty && !isNew)}
                        onClick={cancelEdit}
                        className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving || (!dirty && !isNew)}
                        onClick={() => void save()}
                        className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
                      >
                        {saving
                          ? "Submitting…"
                          : needsApproval
                            ? "Submit for approval"
                            : "Save changes"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </aside>
      </div>

      {pickerOpen && (
        <AddPlanModal
          excludePackageIds={plans.map((p) => p.packageId)}
          onAdd={addFromRegistry}
          onCancel={() => setPickerOpen(false)}
        />
      )}

      {deactivateOpen && selected && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-40">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="deact-title"
            className="flex w-full max-w-[480px] flex-col gap-4 rounded-[14px] bg-white p-6 shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
          >
            <h2 id="deact-title" className="m-0 text-lg leading-[26px] font-bold">
              Deactivate {selected.name}?
            </h2>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-bold text-heading">What happens</span>
              <ul className="m-0 flex list-disc flex-col gap-1.5 pl-[18px] text-[13px] leading-5 text-heading">
                <li>The plan is hidden from new sign-ups in the Stride App immediately.</li>
                <li>Members already on this plan keep AutoPay and their protected price.</li>
                <li>You can reactivate it later. This change is recorded in the Audit Log.</li>
              </ul>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="deact-reason" className="text-[13px] font-semibold text-heading">
                Reason <span className="font-medium text-slate">(required)</span>
              </label>
              <textarea
                id="deact-reason"
                rows={3}
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                placeholder="e.g. Replaced by a new plan"
                className="w-full resize-y rounded-lg border border-field-border px-3 py-2.5 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeactivateOpen(false);
                  setDeactivateReason("");
                }}
                className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!deactivateReason.trim()}
                onClick={confirmDeactivate}
                className="h-10 rounded-lg border-0 bg-danger px-4 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-45"
              >
                Deactivate plan
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <RecoveryToast message={toast.message} tone={toast.tone} />}
    </div>
  );
}

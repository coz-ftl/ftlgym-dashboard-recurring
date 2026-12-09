"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { formatRupiah } from "@/features/dashboard/format";
import { loadPlanRegistryAction } from "../actions";
import { REGISTRY_PAGE_SIZE, type RegistryPlan } from "../types";

/** How many packages to pull per API request while building the full picker list. */
const REGISTRY_FETCH_SIZE = 100;

type Props = {
  /** Package ids already on the Membership Plans list — those stay out of the picker. */
  excludePackageIds: string[];
  /** Called with selected packages; may submit approvals to the API before closing. */
  onAdd: (plans: RegistryPlan[]) => void | Promise<void>;
  onCancel: () => void;
};

/**
 * Add one or more packages from the membership-plans registry as AutoPay plans.
 * Loads the searchable registry once, hides packages already on the list, then pages
 * the remaining results locally (10 per page) so paging never hits empty "already added" pages.
 */
export function AddPlanModal({ excludePackageIds, onAdd, onCancel }: Props) {
  const [allPlans, setAllPlans] = useState<RegistryPlan[]>([]);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [selectedById, setSelectedById] = useState<Map<string, RegistryPlan>>(() => new Map());
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);

  const excluded = useMemo(() => new Set(excludePackageIds), [excludePackageIds]);
  const busy = pending || submitting;

  // Debounce search so we don't hit the API on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // One registry load per search — then filter + paginate on the client.
  useEffect(() => {
    let cancelled = false;

    startTransition(async () => {
      const collected: RegistryPlan[] = [];
      let offset = 0;
      let total = Number.POSITIVE_INFINITY;

      while (!cancelled && offset < total) {
        const result = await loadPlanRegistryAction({
          offset,
          limit: REGISTRY_FETCH_SIZE,
          search: debouncedQuery || undefined,
        });
        if (cancelled) return;

        if (!result.ok) {
          setError({ message: result.message, hint: result.hint });
          setAllPlans([]);
          setPage(0);
          return;
        }

        collected.push(...result.page.plans);
        total = result.page.total;
        offset += result.page.plans.length;

        // Guard against a stuck API that returns an empty page before total is reached.
        if (result.page.plans.length === 0) break;
      }

      if (cancelled) return;

      setError(null);
      setAllPlans(collected);
      setPage(0);
    });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const available = useMemo(
    () => allPlans.filter((plan) => !excluded.has(plan.packageId)),
    [allPlans, excluded],
  );

  const pageCount = Math.max(1, Math.ceil(available.length / REGISTRY_PAGE_SIZE));
  const currentPage = Math.min(Math.max(0, page), pageCount - 1);
  const pageStart = currentPage * REGISTRY_PAGE_SIZE;
  const visible = available.slice(pageStart, pageStart + REGISTRY_PAGE_SIZE);

  const allVisibleSelected =
    visible.length > 0 && visible.every((p) => selectedById.has(p.packageId));
  const selectedCount = selectedById.size;

  function toggleOne(plan: RegistryPlan) {
    setSelectedById((prev) => {
      const next = new Map(prev);
      if (next.has(plan.packageId)) next.delete(plan.packageId);
      else next.set(plan.packageId, plan);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedById((prev) => {
      const next = new Map(prev);
      if (allVisibleSelected) {
        for (const plan of visible) next.delete(plan.packageId);
      } else {
        for (const plan of visible) next.set(plan.packageId, plan);
      }
      return next;
    });
  }

  async function confirmAdd() {
    const picked = [...selectedById.values()].filter((p) => !excluded.has(p.packageId));
    if (picked.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      await onAdd(picked);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-[rgba(16,24,40,0.45)] px-4 pt-[100px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-plan-title"
        className="flex max-h-[min(720px,calc(100vh-140px))] w-full max-w-[760px] flex-col overflow-hidden rounded-[14px] bg-white shadow-[0_24px_48px_rgba(16,24,40,0.2)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-5">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="add-plan-title" className="m-0 text-lg leading-[26px] font-bold">
              Add plans from registry
            </h2>
            <p className="m-0 text-[13px] leading-5 text-slate">
              Select one or more membership packages from the database. Packages already on your list
              are hidden. {REGISTRY_PAGE_SIZE} packages per page.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-lg border border-field-border bg-white px-3 text-sm font-semibold text-heading hover:bg-field-bg"
          >
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-3">
          <label className="relative min-w-[220px] flex-1">
            <span className="sr-only">Search packages</span>
            <svg
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, title or description"
              className="h-10 w-full rounded-lg border border-field-border bg-white pr-3 pl-9 text-sm text-ink"
            />
          </label>
          <button
            type="button"
            disabled={busy || !!error || visible.length === 0}
            onClick={toggleAllVisible}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
          >
            {allVisibleSelected ? "Clear visible" : "Select all visible"}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {busy && (
            <p role="status" className="px-6 py-10 text-center text-sm text-slate">
              {submitting ? "Submitting for approval…" : "Loading packages…"}
            </p>
          )}

          {!busy && error && (
            <div className="mx-6 my-6 rounded-[10px] border border-danger/30 bg-danger-bg px-4 py-3 text-[13px] leading-5 text-danger">
              <p className="m-0 font-semibold">{error.message}</p>
              {error.hint && <p className="mt-1 mb-0 text-danger/90">{error.hint}</p>}
            </div>
          )}

          {!busy && !error && available.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-slate">
              {debouncedQuery
                ? "No packages match this search."
                : allPlans.length > 0
                  ? "Every package from the registry is already on your list."
                  : "No packages found."}
            </p>
          )}

          {!busy &&
            !error &&
            visible.map((plan) => {
              const checked = selectedById.has(plan.packageId);
              return (
                <label
                  key={plan.packageId}
                  className={`flex cursor-pointer gap-3 border-b border-line-soft px-6 py-3.5 hover:bg-blue-50 ${
                    checked ? "bg-blue-50" : "bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOne(plan)}
                    disabled={submitting}
                    className="mt-1 size-4 accent-blue-600"
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-ink">{plan.title}</span>
                      <span className="text-sm font-bold tabular-nums">{formatRupiah(plan.price)}</span>
                    </span>
                    <span className="text-xs text-slate tabular-nums">{plan.code}</span>
                    {plan.description && (
                      <span className="text-[13px] leading-5 text-heading">{plan.description}</span>
                    )}
                    <span className="text-xs text-slate">
                      {plan.type} · {plan.groupTitle || "—"}
                    </span>
                  </span>
                </label>
              );
            })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-field-bg px-6 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate">
              {busy
                ? submitting
                  ? "Submitting…"
                  : "Loading…"
                : `${selectedCount} selected · page ${currentPage + 1} of ${pageCount} · ${available.length} available`}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                disabled={busy || currentPage <= 0}
                onClick={() => setPage(currentPage - 1)}
                className="flex size-8 items-center justify-center rounded-lg border border-line bg-white text-heading disabled:cursor-default disabled:text-neutral"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={busy || currentPage + 1 >= pageCount}
                onClick={() => setPage(currentPage + 1)}
                className="flex size-8 items-center justify-center rounded-lg border border-line bg-white text-heading disabled:cursor-default disabled:text-neutral"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedCount === 0 || submitting}
              onClick={() => void confirmAdd()}
              className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
            >
              {submitting
                ? "Submitting…"
                : `Add ${selectedCount > 0 ? selectedCount : ""} plan${selectedCount === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

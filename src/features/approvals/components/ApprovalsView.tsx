"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Pagination } from "@/components/ui/Pagination";
import { RecoveryToast } from "@/features/recovery/components/RecoveryToast";
import {
  bulkDecideApprovalsAction,
  decideApprovalAction,
  loadAllApprovalsAction,
} from "../actions";
import {
  approvalTypeOptions,
  defaultApprovalsFilters,
  filterApprovals,
  moduleOptions,
  type ApprovalsFilters,
} from "../filters";
import { APPROVALS_PAGE_SIZE, type ApprovalRequest } from "../types";
import { ApprovalDetail } from "./ApprovalDetail";
import { ApprovalsTable } from "./ApprovalsTable";

/**
 * Approvals workspace — fetch from API when the page opens (and when Approvals
 * is clicked in the menu), then filter + paginate on the client.
 * Decide: POST …/approvals/{id}/approve|reject
 * Bulk: POST …/approvals/bulk-approve|bulk-reject
 */
export function ApprovalsView() {
  const searchParams = useSearchParams();
  const focusId = searchParams.get("focus");
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [filters, setFilters] = useState<ApprovalsFilters>(defaultApprovalsFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [comment, setComment] = useState("");
  const [bulkNote, setBulkNote] = useState("");
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [toast, setToast] = useState<{ message: string; tone?: "success" | "error" | "warning" } | null>(
    null,
  );
  const [loading, startLoad] = useTransition();
  const [deciding, startDecide] = useTransition();
  const detailRef = useRef<HTMLDivElement>(null);
  const focusIdRef = useRef(focusId);
  focusIdRef.current = focusId;

  function reload(preferId: string | null = null) {
    startLoad(async () => {
      const result = await loadAllApprovalsAction();
      if (!result.ok) {
        setError({ message: result.message, hint: result.hint });
        setRequests([]);
        setSelectedId(null);
        setCheckedIds(new Set());
        return;
      }
      setError(null);
      setRequests(result.requests);
      setComment("");
      setCheckedIds((prev) => {
        const pending = new Set(
          result.requests.filter((r) => r.status === "pending").map((r) => r.id),
        );
        return new Set([...prev].filter((id) => pending.has(id)));
      });

      const targetId =
        preferId && result.requests.some((r) => r.id === preferId) ? preferId : null;
      if (targetId) {
        const target = result.requests.find((r) => r.id === targetId);
        if (target) {
          setFilters((prev) => ({
            ...prev,
            status: target.status === "pending" ? "pending" : target.status,
          }));
        }
        setSelectedId(targetId);
        setPage(1);
        requestAnimationFrame(() => {
          const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          detailRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
        });
      } else if (!preferId) {
        setSelectedId(null);
      }
    });
  }

  // Fresh fetch whenever Approvals mounts or ?focus= changes.
  useEffect(() => {
    reload(focusId);
  }, [focusId]);

  // Menu click (including while already on /approvals) → reset to pending + re-fetch.
  useEffect(() => {
    function onApprovalsOpen() {
      setFilters(defaultApprovalsFilters());
      setPage(1);
      setSelectedId(null);
      setCheckedIds(new Set());
      setComment("");
      setBulkNote("");
      reload(focusIdRef.current);
    }
    window.addEventListener("ftl:approvals-open", onApprovalsOpen);
    return () => window.removeEventListener("ftl:approvals-open", onApprovalsOpen);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const modules = useMemo(() => moduleOptions(requests), [requests]);
  const types = useMemo(() => approvalTypeOptions(requests), [requests]);

  const filtered = useMemo(() => filterApprovals(requests, filters), [requests, filters]);

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === "pending").length,
    [requests],
  );
  const approvedCount = useMemo(
    () => requests.filter((r) => r.status === "approved").length,
    [requests],
  );
  const rejectedCount = useMemo(
    () => requests.filter((r) => r.status === "rejected").length,
    [requests],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / APPROVALS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * APPROVALS_PAGE_SIZE,
    currentPage * APPROVALS_PAGE_SIZE,
  );

  const selected = selectedId
    ? (filtered.find((r) => r.id === selectedId) ?? null)
    : null;

  const checkedPendingIds = useMemo(() => {
    const pending = new Set(requests.filter((r) => r.status === "pending").map((r) => r.id));
    return [...checkedIds].filter((id) => pending.has(id));
  }, [checkedIds, requests]);

  function changeFilters(next: ApprovalsFilters) {
    setFilters(next);
    setPage(1);
    setSelectedId(null);
    setComment("");
  }

  function select(id: string) {
    if (deciding) return;
    setSelectedId(id);
    setComment("");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    });
  }

  function toggleChecked(id: string) {
    if (deciding) return;
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllPendingOnPage() {
    if (deciding) return;
    const pendingOnPage = pageRows.filter((r) => r.status === "pending");
    if (pendingOnPage.length === 0) return;
    const allChecked = pendingOnPage.every((r) => checkedIds.has(r.id));
    setCheckedIds((prev) => {
      const next = new Set(prev);
      for (const row of pendingOnPage) {
        if (allChecked) next.delete(row.id);
        else next.add(row.id);
      }
      return next;
    });
  }

  function decide(decision: "approved" | "rejected") {
    if (!selected || selected.status !== "pending" || deciding) return;
    if (decision === "rejected" && !comment.trim()) {
      setToast({ message: "Add a comment to reject this request.", tone: "warning" });
      return;
    }

    const id = selected.id;
    const note =
      decision === "rejected" ? comment.trim() : comment.trim() || "Approved";

    startDecide(async () => {
      const result = await decideApprovalAction(id, decision, note);
      if (!result.ok) {
        setToast({ message: result.message, tone: "error" });
        return;
      }
      setComment("");
      setCheckedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setToast({
        message:
          decision === "approved"
            ? "Approved. The change is scheduled and logged."
            : "Rejected. The requester has been notified.",
      });
      setFilters((prev) => ({ ...prev, status: decision }));
      reload(id);
    });
  }

  function bulkDecide(decision: "approved" | "rejected") {
    if (deciding || checkedPendingIds.length === 0) return;
    if (decision === "rejected" && !bulkNote.trim()) {
      setToast({ message: "Add a note to reject the selected requests.", tone: "warning" });
      return;
    }

    const ids = [...checkedPendingIds];
    const note =
      decision === "rejected" ? bulkNote.trim() : bulkNote.trim() || "Approved";

    startDecide(async () => {
      const result = await bulkDecideApprovalsAction(ids, decision, note);
      if (!result.ok) {
        setToast({ message: result.message, tone: "error" });
        return;
      }
      setBulkNote("");
      setCheckedIds(new Set());
      setToast({
        message:
          decision === "approved"
            ? `Approved ${ids.length} request${ids.length === 1 ? "" : "s"}.`
            : `Rejected ${ids.length} request${ids.length === 1 ? "" : "s"}.`,
      });
      setFilters((prev) => ({ ...prev, status: decision }));
      reload(null);
    });
  }

  return (
    <div className="relative flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search approvals"
          placeholder="Search module, plan, key or requester"
          value={filters.search}
          onChange={(e) => changeFilters({ ...filters, search: e.target.value })}
          className="h-10 max-w-[320px] flex-[1_1_240px] rounded-lg border border-field-border bg-white px-3 text-sm text-ink placeholder:text-slate"
        />
        <FilterSelect
          label="Module"
          value={filters.module}
          options={modules}
          onChange={(module) => changeFilters({ ...filters, module })}
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          options={[
            { value: "all", label: `All statuses (${requests.length})` },
            { value: "pending", label: `Pending (${pendingCount})` },
            { value: "approved", label: `Approved (${approvedCount})` },
            { value: "rejected", label: `Rejected (${rejectedCount})` },
          ]}
          onChange={(status) => changeFilters({ ...filters, status })}
        />
        <FilterSelect
          label="Approval type"
          value={filters.approvalType}
          options={types}
          onChange={(approvalType) => changeFilters({ ...filters, approvalType })}
        />
        <button
          type="button"
          onClick={() => changeFilters(defaultApprovalsFilters())}
          disabled={
            filters.search === "" &&
            filters.module === "all" &&
            filters.status === "pending" &&
            filters.approvalType === "all"
          }
          className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
        >
          Reset
        </button>
        <span role="status" className="ml-auto text-[13px] text-slate">
          {filtered.length} of {requests.length}
        </span>
      </div>

      {checkedPendingIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk approval actions"
          className="flex flex-wrap items-end gap-2 rounded-[10px] border border-line bg-white px-4 py-3"
        >
          <span className="mb-2 text-[13px] font-semibold text-heading">
            {checkedPendingIds.length} selected
          </span>
          <div className="flex min-w-[220px] flex-[1_1_240px] flex-col gap-1">
            <label htmlFor="bulk-approval-note" className="text-[12px] font-semibold text-heading">
              Note{" "}
              <span className="font-medium text-slate">(required to reject)</span>
            </label>
            <input
              id="bulk-approval-note"
              type="text"
              value={bulkNote}
              disabled={deciding}
              onChange={(e) => setBulkNote(e.target.value)}
              placeholder="Optional for approve"
              className="h-10 w-full rounded-lg border border-field-border bg-white px-3 text-sm text-ink placeholder:text-slate disabled:opacity-45"
            />
          </div>
          <button
            type="button"
            disabled={deciding}
            onClick={() => setCheckedIds(new Set())}
            className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={deciding}
            onClick={() => bulkDecide("rejected")}
            className="h-10 rounded-lg border border-[#f4b5af] bg-white px-3.5 text-sm font-semibold text-danger hover:bg-danger-bg disabled:cursor-default disabled:opacity-45"
          >
            {deciding ? "Working…" : "Reject selected"}
          </button>
          <button
            type="button"
            disabled={deciding}
            onClick={() => bulkDecide("approved")}
            className="h-10 rounded-lg border-0 bg-blue-600 px-4 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-default disabled:opacity-45"
          >
            {deciding ? "Working…" : "Approve selected"}
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-[10px] border border-danger/30 bg-danger-bg px-4 py-3 text-[13px] leading-5 text-danger">
          <p className="m-0 font-semibold">{error.message}</p>
          {error.hint && <p className="mt-1 mb-0 text-danger/90">{error.hint}</p>}
        </div>
      )}

      {!error && loading && requests.length === 0 && (
        <p
          role="status"
          className="rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
        >
          Loading approvals…
        </p>
      )}

      {!error && !(loading && requests.length === 0) && (
        <section
          aria-label="Approval list"
          className="overflow-hidden rounded-xl border border-line bg-white"
        >
          <ApprovalsTable
            rows={pageRows}
            selectedId={selectedId}
            checkedIds={checkedIds}
            emptyMessage="No approval requests match these filters."
            onSelect={select}
            onToggleChecked={toggleChecked}
            onToggleAllPendingOnPage={toggleAllPendingOnPage}
          />
          <Pagination
            page={currentPage}
            pageSize={APPROVALS_PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </section>
      )}

      <div ref={detailRef}>
        {selected && (
          <ApprovalDetail
            request={selected}
            comment={comment}
            busy={deciding}
            onCommentChange={setComment}
            onApprove={() => decide("approved")}
            onReject={() => decide("rejected")}
          />
        )}
      </div>

      {toast && <RecoveryToast message={toast.message} tone={toast.tone} />}
    </div>
  );
}

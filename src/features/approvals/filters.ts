import { approvalSubject, approvalTypeTitle } from "./display";
import type { ApprovalRequest, ApprovalStatus } from "./types";

export type ApprovalsFilters = {
  search: string;
  module: string; // "all" or module_name
  status: "all" | ApprovalStatus;
  approvalType: string; // "all" or approval_type
};

export function defaultApprovalsFilters(): ApprovalsFilters {
  return {
    search: "",
    module: "all",
    status: "pending",
    approvalType: "all",
  };
}

export function filterApprovals(
  rows: ApprovalRequest[],
  filters: ApprovalsFilters,
): ApprovalRequest[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.module !== "all" && row.moduleName !== filters.module) return false;
    if (filters.approvalType !== "all" && row.approvalType !== filters.approvalType) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      approvalTypeTitle(row),
      approvalSubject(row),
      row.moduleName,
      row.tableName,
      row.dataKey,
      row.createdBy,
      row.note,
      row.approvalType,
      row.id,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function moduleOptions(rows: ApprovalRequest[]): { value: string; label: string }[] {
  const names = [...new Set(rows.map((r) => r.moduleName).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
  return [{ value: "all", label: "All modules" }, ...names.map((n) => ({ value: n, label: n }))];
}

export function approvalTypeOptions(rows: ApprovalRequest[]): { value: string; label: string }[] {
  const types = [...new Set(rows.map((r) => r.approvalType).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
  return [
    { value: "all", label: "All types" },
    ...types.map((t) => ({
      value: t,
      label: t.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    })),
  ];
}

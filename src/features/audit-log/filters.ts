import { auditActionTitle, auditSubject } from "./display";
import type { AuditLogEntry } from "./types";

export type AuditLogFilters = {
  search: string;
  module: string;
  action: string;
};

export function defaultAuditLogFilters(): AuditLogFilters {
  return {
    search: "",
    module: "all",
    action: "all",
  };
}

export function filterAuditLog(
  rows: AuditLogEntry[],
  filters: AuditLogFilters,
): AuditLogEntry[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.module !== "all" && row.moduleName !== filters.module) return false;
    if (filters.action !== "all" && row.actionType !== filters.action) return false;
    if (!q) return true;
    const haystack = [
      auditActionTitle(row),
      auditSubject(row),
      row.id,
      row.actionType,
      row.moduleName,
      row.tableName,
      row.dataKey,
      row.approvalId,
      row.createdBy,
      row.note,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function moduleOptions(rows: AuditLogEntry[]): { value: string; label: string }[] {
  const names = [...new Set(rows.map((r) => r.moduleName).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
  return [{ value: "all", label: "All modules" }, ...names.map((n) => ({ value: n, label: n }))];
}

export function actionOptions(rows: AuditLogEntry[]): { value: string; label: string }[] {
  const types = [...new Set(rows.map((r) => r.actionType).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
  return [
    { value: "all", label: "All actions" },
    ...types.map((t) => ({
      value: t,
      label: t.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    })),
  ];
}

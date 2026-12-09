import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type {
  AuditApiRow,
  AuditLogEntry,
  AuditsListResponse,
  AuditsPage,
} from "./types";
import { AUDIT_LOG_PAGE_SIZE } from "./types";

const AUDITS_PATH = "/membership/v1/recurring/audits";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value == null) return null;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return asRecord(parsed);
    } catch {
      return null;
    }
  }
  if (typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function displayPerson(name: unknown, id: unknown): string {
  if (typeof name === "string" && name.trim()) return name.trim();
  if (id == null || id === "") return "—";
  return `User ${String(id)}`;
}

function toAuditLogEntry(row: AuditApiRow): AuditLogEntry {
  const dataKey = row.data_key != null && String(row.data_key) !== "" ? String(row.data_key) : "";
  const approvalId =
    row.approval_id != null && String(row.approval_id) !== "" ? String(row.approval_id) : "";

  return {
    id: String(row.id),
    actionType: (row.action_type ?? "").trim() || "change",
    moduleName: (row.module_name ?? "").trim() || "Unknown module",
    tableName: (row.table_name ?? "").trim() || "",
    dataKey,
    approvalId,
    oldData: asRecord(row.old_data),
    newData: asRecord(row.new_data),
    note: (row.note ?? "").trim(),
    createdBy: displayPerson(row.created_by_name, row.created_by),
    createdAt: row.created_at ?? null,
  };
}

/** Load one page of audit log entries. */
export async function fetchAuditsPage(options?: {
  offset?: number;
  limit?: number;
  moduleName?: string;
  actionType?: string;
}): Promise<AuditsPage> {
  const offset = Math.max(0, options?.offset ?? 0);
  const limit = Math.max(1, options?.limit ?? AUDIT_LOG_PAGE_SIZE);
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  });
  if (options?.moduleName?.trim()) params.set("module_name", options.moduleName.trim());
  if (options?.actionType?.trim()) params.set("action_type", options.actionType.trim());

  const body = await callApi<AuditsListResponse>(`${AUDITS_PATH}?${params.toString()}`);
  if (!body) throw new RecurringApiError("The API could not find the audit log (HTTP 404).");

  const rows = Array.isArray(body.data) ? body.data : [];
  const totalRaw = Number(body.meta?.total);
  const total = Number.isFinite(totalRaw) && totalRaw >= 0 ? totalRaw : offset + rows.length;

  return {
    entries: rows.map(toAuditLogEntry),
    total,
    offset,
    limit,
  };
}

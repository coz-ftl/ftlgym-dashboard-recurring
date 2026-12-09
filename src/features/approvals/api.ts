import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type {
  ApprovalApiRow,
  ApprovalDecideResponse,
  ApprovalDecision,
  ApprovalRequest,
  ApprovalStatus,
  ApprovalsListResponse,
  ApprovalsPage,
} from "./types";
import { APPROVALS_PAGE_SIZE } from "./types";

const APPROVALS_PATH = "/membership/v1/recurring/approvals";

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

function normalizeStatus(raw: string | null | undefined): ApprovalStatus {
  const value = (raw ?? "pending").trim().toLowerCase().replace(/\s+/g, "_");
  if (value === "approved" || value === "approve") return "approved";
  if (value === "rejected" || value === "reject") return "rejected";
  if (value === "pending" || value === "pending_approval") return "pending";
  return "pending";
}

function displayPerson(name: unknown, id: unknown): string {
  if (typeof name === "string" && name.trim()) return name.trim();
  if (id == null || id === "") return "—";
  return `User ${String(id)}`;
}

function toApprovalRequest(row: ApprovalApiRow): ApprovalRequest {
  const dataKey = row.data_key != null && String(row.data_key) !== "" ? String(row.data_key) : "";

  const tableId = row.table_id != null && String(row.table_id) !== "" ? String(row.table_id) : "";

  return {
    id: String(row.id),
    approvalType: (row.approval_type ?? "").trim() || "change",
    moduleName: (row.module_name ?? "").trim() || "Unknown module",
    tableName: (row.table_name ?? "").trim() || "",
    tableId,
    dataKey,
    oldData: asRecord(row.old_data),
    newData: asRecord(row.new_data),
    status: normalizeStatus(row.status),
    note: (row.note ?? "").trim(),
    createdBy: displayPerson(row.created_by_name, row.created_by),
    createdAt: row.created_at ?? null,
    approvedBy: displayPerson(row.approved_by_name, row.approved_by),
    approvedAt: row.approved_at ?? null,
  };
}

/** Load one page of approval requests. */
export async function fetchApprovalsPage(options?: {
  offset?: number;
  limit?: number;
  /** e.g. pending | approved | rejected */
  status?: string;
  /** e.g. Membership Plan */
  moduleName?: string;
}): Promise<ApprovalsPage> {
  const offset = Math.max(0, options?.offset ?? 0);
  const limit = Math.max(1, options?.limit ?? APPROVALS_PAGE_SIZE);
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  });
  if (options?.status?.trim()) params.set("status", options.status.trim());
  if (options?.moduleName?.trim()) params.set("module_name", options.moduleName.trim());

  const body = await callApi<ApprovalsListResponse>(`${APPROVALS_PATH}?${params.toString()}`);
  if (!body) throw new RecurringApiError("The API could not find the approvals list (HTTP 404).");

  const rows = Array.isArray(body.data) ? body.data : [];
  const totalRaw = Number(body.meta?.total);
  const total = Number.isFinite(totalRaw) && totalRaw >= 0 ? totalRaw : offset + rows.length;

  return {
    requests: rows.map(toApprovalRequest),
    total,
    offset,
    limit,
  };
}

/**
 * Approve or reject one request.
 * POST …/approvals/{id}/approve|reject  { note }
 */
export async function decideApproval(
  id: string,
  decision: ApprovalDecision,
  note?: string,
): Promise<void> {
  const action = decision === "approved" ? "approve" : "reject";
  const body = await callApi<ApprovalDecideResponse>(
    `${APPROVALS_PATH}/${encodeURIComponent(id)}/${action}`,
    {
      body: { note: note?.trim() ?? "" },
    },
  );
  if (!body) {
    throw new RecurringApiError(
      `The API could not find the approval ${action} endpoint (HTTP 404).`,
    );
  }
}

function toApprovalIds(ids: string[]): Array<number | string> {
  return ids
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => (/^\d+$/.test(id) ? Number(id) : id));
}

/**
 * Approve or reject many requests.
 * POST …/approvals/bulk-approve|bulk-reject  { approval_ids, note? }
 */
export async function bulkDecideApprovals(
  ids: string[],
  decision: ApprovalDecision,
  note?: string,
): Promise<void> {
  const approvalIds = toApprovalIds(ids);
  if (approvalIds.length === 0) {
    throw new RecurringApiError("Select at least one approval request.");
  }

  const action = decision === "approved" ? "bulk-approve" : "bulk-reject";
  const trimmed = note?.trim() ?? "";
  const body = await callApi<ApprovalDecideResponse>(`${APPROVALS_PATH}/${action}`, {
    body: {
      approval_ids: approvalIds,
      ...(trimmed ? { note: trimmed } : {}),
    },
  });
  if (!body) {
    throw new RecurringApiError(
      `The API could not find the approval ${action} endpoint (HTTP 404).`,
    );
  }
}

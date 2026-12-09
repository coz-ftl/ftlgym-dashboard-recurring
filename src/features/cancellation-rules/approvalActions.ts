"use server";

import { unstable_rethrow } from "next/navigation";
import { fetchApprovalsPage } from "@/features/approvals/api";
import { RecurringApiError } from "@/lib/recurringApi";
import {
  fetchConfiguredCancellationRules,
  submitCancellationRulesInsertApproval,
  submitCancellationRulesUpdateApproval,
} from "./approvalApi";
import {
  friendlyCancellationRulesApprovalError,
  isDuplicatePendingApproval,
} from "./approvalErrors";
import { CANCELLATION_RULES_DATA_KEY, CANCELLATION_RULES_MODULE_NAME } from "./approvalTypes";
import type { CancellationSettings } from "./rules";

export type CancellationRulesApprovalResult =
  | { ok: true; alreadyPending?: boolean; mode: "insert" | "update"; approvalId?: string }
  | { ok: false; message: string; hint?: string };

export type PendingCancellationRulesResult =
  | { ok: true; pending: boolean; approvalId?: string; tableId?: string }
  | { ok: false; message: string; hint?: string; pending: false };

export type ConfiguredCancellationRulesLoadResult =
  | { ok: true; found: true; settings: CancellationSettings; tableId: string }
  | { ok: true; found: false }
  | { ok: false; message: string; hint?: string };

/**
 * Approved Cancellation Rules from
 * GET /membership/v1/recurring/cancel-rules/configured[/{row_id}]
 */
export async function loadConfiguredCancellationRulesAction(
  preferredRowId?: string,
): Promise<ConfiguredCancellationRulesLoadResult> {
  try {
    const configured = await fetchConfiguredCancellationRules(preferredRowId);
    if (!configured) return { ok: true, found: false };
    return {
      ok: true,
      found: true,
      settings: configured.settings,
      tableId: configured.tableId,
    };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t load configured Cancellation Rules." };
  }
}

/** Submit insert (no table_id) or update (with table_id) for Cancellation Rules. */
export async function submitCancellationRulesApprovalAction(
  previous: CancellationSettings,
  next: CancellationSettings,
  options?: { tableId?: string; note?: string },
): Promise<CancellationRulesApprovalResult> {
  const tableId = options?.tableId?.trim();
  const note = options?.note;
  const mode = tableId ? "update" : "insert";

  try {
    const submitted = tableId
      ? await submitCancellationRulesUpdateApproval(previous, next, tableId, note)
      : await submitCancellationRulesInsertApproval(next, note);
    return { ok: true, mode, approvalId: submitted.approvalId };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError && isDuplicatePendingApproval(error.message)) {
      const pending = await loadPendingCancellationRulesApprovalAction();
      return {
        ok: true,
        alreadyPending: true,
        mode,
        approvalId: pending.ok ? pending.approvalId : undefined,
      };
    }
    if (error instanceof RecurringApiError) {
      return {
        ok: false,
        message: friendlyCancellationRulesApprovalError(error.message),
        hint: error.hint,
      };
    }
    return { ok: false, message: "Couldn’t submit Cancellation Rules for approval." };
  }
}

/** Pending Cancellation Rules approval + optional table_id from approvals history. */
export async function loadPendingCancellationRulesApprovalAction(): Promise<PendingCancellationRulesResult> {
  try {
    let offset = 0;
    let total = Number.POSITIVE_INFINITY;
    const limit = 25;
    let pendingId: string | undefined;
    let tableId: string | undefined;

    while (offset < total) {
      const page = await fetchApprovalsPage({
        offset,
        limit,
        status: "pending",
        moduleName: CANCELLATION_RULES_MODULE_NAME,
      });
      total = page.total;
      for (const request of page.requests) {
        if (request.dataKey && request.dataKey !== CANCELLATION_RULES_DATA_KEY) continue;
        if (!pendingId) pendingId = request.id;
        if (request.tableId && !tableId) tableId = request.tableId;
      }
      offset += page.requests.length;
      if (page.requests.length === 0) break;
    }

    if (!tableId) {
      const approved = await fetchApprovalsPage({
        offset: 0,
        limit: 25,
        status: "approved",
        moduleName: CANCELLATION_RULES_MODULE_NAME,
      });
      for (const request of approved.requests) {
        if (request.dataKey && request.dataKey !== CANCELLATION_RULES_DATA_KEY) continue;
        if (request.tableId) {
          tableId = request.tableId;
          break;
        }
      }
    }

    if (pendingId) {
      return { ok: true, pending: true, approvalId: pendingId, ...(tableId ? { tableId } : {}) };
    }
    return { ok: true, pending: false, ...(tableId ? { tableId } : {}) };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint, pending: false };
    }
    return {
      ok: false,
      message: "Couldn’t load pending Cancellation Rules approvals.",
      pending: false,
    };
  }
}

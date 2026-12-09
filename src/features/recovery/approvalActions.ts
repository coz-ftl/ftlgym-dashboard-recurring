"use server";

import { unstable_rethrow } from "next/navigation";
import { fetchApprovalsPage } from "@/features/approvals/api";
import { RecurringApiError } from "@/lib/recurringApi";
import {
  fetchConfiguredRecoveryRules,
  submitRecoveryRulesInsertApproval,
  submitRecoveryRulesUpdateApproval,
} from "./approvalApi";
import { friendlyRecoveryRulesApprovalError, isDuplicatePendingApproval } from "./approvalErrors";
import {
  RECOVERY_RULES_DATA_KEY,
  RECOVERY_RULES_MODULE_NAME,
  recoveryRulesFromTableRow,
} from "./approvalTypes";
import { DEFAULT_RECOVERY_RULES, type RecoveryRules } from "./rules";

export type RecoveryRulesApprovalResult =
  | { ok: true; alreadyPending?: boolean; mode: "insert" | "update" }
  | { ok: false; message: string; hint?: string };

export type PendingRecoveryRulesResult =
  | {
      ok: true;
      pending: boolean;
      approvalId?: string;
      note?: string;
      requested?: RecoveryRules;
      /** Known configured row id from an approvals record, when available. */
      tableId?: string;
    }
  | {
      ok: false;
      message: string;
      hint?: string;
      pending: false;
    };

export type ConfiguredRecoveryRulesLoadResult =
  | { ok: true; found: true; rules: RecoveryRules; tableId: string }
  | { ok: true; found: false }
  | { ok: false; message: string; hint?: string };

/**
 * Approved Recovery Rules from
 * GET /membership/v1/recurring/recovery-rules/configured[/{row_id}]
 */
export async function loadConfiguredRecoveryRulesAction(
  preferredRowId?: string,
): Promise<ConfiguredRecoveryRulesLoadResult> {
  try {
    const configured = await fetchConfiguredRecoveryRules(preferredRowId);
    if (!configured) return { ok: true, found: false };
    return { ok: true, found: true, rules: configured.rules, tableId: configured.tableId };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t load configured Recovery Rules." };
  }
}

/** Submit insert (no table_id yet) or update (with table_id) for Recovery Rules. */
export async function submitRecoveryRulesApprovalAction(
  previous: RecoveryRules,
  next: RecoveryRules,
  options?: { tableId?: string; note?: string },
): Promise<RecoveryRulesApprovalResult> {
  const tableId = options?.tableId?.trim();
  const note = options?.note;
  const mode = tableId ? "update" : "insert";

  try {
    if (tableId) {
      await submitRecoveryRulesUpdateApproval(previous, next, tableId, note);
    } else {
      await submitRecoveryRulesInsertApproval(next, note);
    }
    return { ok: true, mode };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError && isDuplicatePendingApproval(error.message)) {
      return { ok: true, alreadyPending: true, mode };
    }
    if (error instanceof RecurringApiError) {
      return {
        ok: false,
        message: friendlyRecoveryRulesApprovalError(error.message),
        hint: error.hint,
      };
    }
    return { ok: false, message: "Couldn’t submit Recovery Rules for approval." };
  }
}

/**
 * Pending Recovery Rules approval from
 * GET /approvals?status=pending&module_name=Recovery Rules
 * Also returns a table_id when any Recovery Rules approval already has one.
 */
export async function loadPendingRecoveryRulesApprovalAction(): Promise<PendingRecoveryRulesResult> {
  try {
    let offset = 0;
    let total = Number.POSITIVE_INFINITY;
    const limit = 25;
    let pending:
      | {
          approvalId: string;
          note?: string;
          requested: RecoveryRules;
          tableId?: string;
        }
      | null = null;
    let tableId: string | undefined;

    while (offset < total) {
      const page = await fetchApprovalsPage({
        offset,
        limit,
        status: "pending",
        moduleName: RECOVERY_RULES_MODULE_NAME,
      });
      total = page.total;

      for (const request of page.requests) {
        if (request.dataKey && request.dataKey !== RECOVERY_RULES_DATA_KEY) continue;
        if (request.tableId && !tableId) tableId = request.tableId;
        if (!pending && request.newData) {
          pending = {
            approvalId: request.id,
            note: request.note || undefined,
            requested: recoveryRulesFromTableRow(request.newData, DEFAULT_RECOVERY_RULES),
            ...(request.tableId ? { tableId: request.tableId } : {}),
          };
        }
      }

      offset += page.requests.length;
      if (page.requests.length === 0) break;
    }

    // If pending has no table_id yet, look at approved rows for the configured id.
    if (!tableId && !pending?.tableId) {
      const approved = await fetchApprovalsPage({
        offset: 0,
        limit: 25,
        status: "approved",
        moduleName: RECOVERY_RULES_MODULE_NAME,
      });
      for (const request of approved.requests) {
        if (request.dataKey && request.dataKey !== RECOVERY_RULES_DATA_KEY) continue;
        if (request.tableId) {
          tableId = request.tableId;
          break;
        }
      }
    }

    if (pending) {
      return {
        ok: true,
        pending: true,
        approvalId: pending.approvalId,
        note: pending.note,
        requested: pending.requested,
        tableId: pending.tableId || tableId,
      };
    }

    return { ok: true, pending: false, ...(tableId ? { tableId } : {}) };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint, pending: false };
    }
    return {
      ok: false,
      message: "Couldn’t load pending Recovery Rules approvals.",
      pending: false,
    };
  }
}

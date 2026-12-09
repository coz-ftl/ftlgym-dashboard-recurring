"use server";

import { unstable_rethrow } from "next/navigation";
import { fetchApprovalsPage } from "@/features/approvals/api";
import { RecurringApiError } from "@/lib/recurringApi";
import {
  fetchConfiguredBillingRules,
  submitBillingRulesInsertApproval,
  submitBillingRulesUpdateApproval,
} from "./approvalApi";
import { friendlyBillingRulesApprovalError, isDuplicatePendingApproval } from "./approvalErrors";
import { BILLING_RULES_DATA_KEY, BILLING_RULES_MODULE_NAME } from "./approvalTypes";
import type { BillingRules } from "./rules";

export type BillingRulesApprovalResult =
  | { ok: true; alreadyPending?: boolean; mode: "insert" | "update" }
  | { ok: false; message: string; hint?: string };

export type PendingBillingRulesResult =
  | { ok: true; pending: boolean; approvalId?: string; tableId?: string }
  | { ok: false; message: string; hint?: string; pending: false };

export type ConfiguredBillingRulesLoadResult =
  | { ok: true; found: true; rules: BillingRules; tableId: string }
  | { ok: true; found: false }
  | { ok: false; message: string; hint?: string };

/**
 * Approved Billing Rules from
 * GET /membership/v1/recurring/billing-rules/configured[/{row_id}]
 */
export async function loadConfiguredBillingRulesAction(
  preferredRowId?: string,
): Promise<ConfiguredBillingRulesLoadResult> {
  try {
    const configured = await fetchConfiguredBillingRules(preferredRowId);
    if (!configured) return { ok: true, found: false };
    return { ok: true, found: true, rules: configured.rules, tableId: configured.tableId };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t load configured Billing Rules." };
  }
}

/** Submit insert (no table_id) or update (with table_id) for Billing Rules. */
export async function submitBillingRulesApprovalAction(
  previous: BillingRules,
  next: BillingRules,
  options?: { tableId?: string; note?: string },
): Promise<BillingRulesApprovalResult> {
  const tableId = options?.tableId?.trim();
  const note = options?.note;
  const mode = tableId ? "update" : "insert";

  try {
    if (tableId) {
      await submitBillingRulesUpdateApproval(previous, next, tableId, note);
    } else {
      await submitBillingRulesInsertApproval(next, note);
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
        message: friendlyBillingRulesApprovalError(error.message),
        hint: error.hint,
      };
    }
    return { ok: false, message: "Couldn't submit Billing Rules for approval." };
  }
}

/** Pending Billing Rules approval + optional table_id from approvals history. */
export async function loadPendingBillingRulesApprovalAction(): Promise<PendingBillingRulesResult> {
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
        moduleName: BILLING_RULES_MODULE_NAME,
      });
      total = page.total;
      for (const request of page.requests) {
        if (request.dataKey && request.dataKey !== BILLING_RULES_DATA_KEY) continue;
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
        moduleName: BILLING_RULES_MODULE_NAME,
      });
      for (const request of approved.requests) {
        if (request.dataKey && request.dataKey !== BILLING_RULES_DATA_KEY) continue;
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
    return { ok: false, message: "Couldn't load pending Billing Rules approvals.", pending: false };
  }
}

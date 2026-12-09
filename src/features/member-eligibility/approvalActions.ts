"use server";

import { unstable_rethrow } from "next/navigation";
import { fetchApprovalsPage } from "@/features/approvals/api";
import { RecurringApiError } from "@/lib/recurringApi";
import {
  fetchConfiguredMemberEligibility,
  submitMemberEligibilityInsertApproval,
  submitMemberEligibilityUpdateApproval,
} from "./approvalApi";
import {
  friendlyMemberEligibilityApprovalError,
  isDuplicatePendingApproval,
} from "./approvalErrors";
import { MEMBER_ELIGIBILITY_DATA_KEY, MEMBER_ELIGIBILITY_MODULE_NAME } from "./approvalTypes";
import type { EligibilitySettings } from "./rules";

export type MemberEligibilityApprovalResult =
  | { ok: true; alreadyPending?: boolean; mode: "insert" | "update"; approvalId?: string }
  | { ok: false; message: string; hint?: string };

export type PendingMemberEligibilityResult =
  | { ok: true; pending: boolean; approvalId?: string; tableId?: string }
  | { ok: false; message: string; hint?: string; pending: false };

export type ConfiguredMemberEligibilityLoadResult =
  | { ok: true; found: true; settings: EligibilitySettings; tableId: string }
  | { ok: true; found: false }
  | { ok: false; message: string; hint?: string };

/**
 * Approved Member Eligibility from
 * GET /membership/v1/recurring/member-eligibility/configured[/{row_id}]
 */
export async function loadConfiguredMemberEligibilityAction(
  preferredRowId?: string,
): Promise<ConfiguredMemberEligibilityLoadResult> {
  try {
    const configured = await fetchConfiguredMemberEligibility(preferredRowId);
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
    return { ok: false, message: "Couldn’t load configured Member Eligibility." };
  }
}

/** Submit insert (no table_id) or update (with table_id) for Member Eligibility. */
export async function submitMemberEligibilityApprovalAction(
  previous: EligibilitySettings,
  next: EligibilitySettings,
  options?: { tableId?: string; note?: string },
): Promise<MemberEligibilityApprovalResult> {
  const tableId = options?.tableId?.trim();
  const note = options?.note;
  const mode = tableId ? "update" : "insert";

  try {
    const submitted = tableId
      ? await submitMemberEligibilityUpdateApproval(previous, next, tableId, note)
      : await submitMemberEligibilityInsertApproval(next, note);
    return { ok: true, mode, approvalId: submitted.approvalId };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError && isDuplicatePendingApproval(error.message)) {
      const pending = await loadPendingMemberEligibilityApprovalAction();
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
        message: friendlyMemberEligibilityApprovalError(error.message),
        hint: error.hint,
      };
    }
    return { ok: false, message: "Couldn’t submit Member Eligibility for approval." };
  }
}

/** Pending Member Eligibility approval + optional table_id from approvals history. */
export async function loadPendingMemberEligibilityApprovalAction(): Promise<PendingMemberEligibilityResult> {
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
        moduleName: MEMBER_ELIGIBILITY_MODULE_NAME,
      });
      total = page.total;
      for (const request of page.requests) {
        if (request.dataKey && request.dataKey !== MEMBER_ELIGIBILITY_DATA_KEY) continue;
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
        moduleName: MEMBER_ELIGIBILITY_MODULE_NAME,
      });
      for (const request of approved.requests) {
        if (request.dataKey && request.dataKey !== MEMBER_ELIGIBILITY_DATA_KEY) continue;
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
      message: "Couldn’t load pending Member Eligibility approvals.",
      pending: false,
    };
  }
}

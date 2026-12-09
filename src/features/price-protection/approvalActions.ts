"use server";

import { unstable_rethrow } from "next/navigation";
import { fetchApprovalsPage } from "@/features/approvals/api";
import { RecurringApiError } from "@/lib/recurringApi";
import {
  fetchConfiguredPriceProtection,
  submitPriceProtectionInsertApproval,
  submitPriceProtectionUpdateApproval,
} from "./approvalApi";
import {
  friendlyPriceProtectionApprovalError,
  isDuplicatePendingApproval,
} from "./approvalErrors";
import { PRICE_PROTECTION_DATA_KEY, PRICE_PROTECTION_MODULE_NAME } from "./approvalTypes";
import type { PriceProtectionSettings } from "./rules";

export type PriceProtectionApprovalResult =
  | { ok: true; alreadyPending?: boolean; mode: "insert" | "update"; approvalId?: string }
  | { ok: false; message: string; hint?: string };

export type PendingPriceProtectionResult =
  | { ok: true; pending: boolean; approvalId?: string; tableId?: string }
  | { ok: false; message: string; hint?: string; pending: false };

export type ConfiguredPriceProtectionLoadResult =
  | { ok: true; found: true; settings: PriceProtectionSettings; tableId: string }
  | { ok: true; found: false }
  | { ok: false; message: string; hint?: string };

/**
 * Approved Price Protection from
 * GET /membership/v1/recurring/price-protection/configured[/{row_id}]
 */
export async function loadConfiguredPriceProtectionAction(
  preferredRowId?: string,
): Promise<ConfiguredPriceProtectionLoadResult> {
  try {
    const configured = await fetchConfiguredPriceProtection(preferredRowId);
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
    return { ok: false, message: "Couldn’t load configured Price Protection." };
  }
}

/** Submit insert (no table_id) or update (with table_id) for Price Protection. */
export async function submitPriceProtectionApprovalAction(
  previous: PriceProtectionSettings,
  next: PriceProtectionSettings,
  options?: { tableId?: string; note?: string },
): Promise<PriceProtectionApprovalResult> {
  const tableId = options?.tableId?.trim();
  const note = options?.note;
  const mode = tableId ? "update" : "insert";

  try {
    const submitted = tableId
      ? await submitPriceProtectionUpdateApproval(previous, next, tableId, note)
      : await submitPriceProtectionInsertApproval(next, note);
    return { ok: true, mode, approvalId: submitted.approvalId };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError && isDuplicatePendingApproval(error.message)) {
      // Surface the existing pending row so the UI can open Approvals on it.
      const pending = await loadPendingPriceProtectionApprovalAction();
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
        message: friendlyPriceProtectionApprovalError(error.message),
        hint: error.hint,
      };
    }
    return { ok: false, message: "Couldn’t submit Price Protection for approval." };
  }
}

/** Pending Price Protection approval + optional table_id from approvals history. */
export async function loadPendingPriceProtectionApprovalAction(): Promise<PendingPriceProtectionResult> {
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
        moduleName: PRICE_PROTECTION_MODULE_NAME,
      });
      total = page.total;
      for (const request of page.requests) {
        if (request.dataKey && request.dataKey !== PRICE_PROTECTION_DATA_KEY) continue;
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
        moduleName: PRICE_PROTECTION_MODULE_NAME,
      });
      for (const request of approved.requests) {
        if (request.dataKey && request.dataKey !== PRICE_PROTECTION_DATA_KEY) continue;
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
      message: "Couldn’t load pending Price Protection approvals.",
      pending: false,
    };
  }
}

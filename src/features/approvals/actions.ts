"use server";

import { unstable_rethrow } from "next/navigation";
import { RecurringApiError } from "@/lib/recurringApi";
import { bulkDecideApprovals, decideApproval, fetchApprovalsPage } from "./api";
import { APPROVALS_PAGE_SIZE, type ApprovalDecision, type ApprovalsPage } from "./types";

export type ApprovalsLoadResult =
  | { ok: true; page: ApprovalsPage }
  | { ok: false; message: string; hint?: string };

export type ApprovalDecideResult =
  | { ok: true }
  | { ok: false; message: string; hint?: string };

/** Load one page of approval requests. */
export async function loadApprovalsAction(options?: {
  offset?: number;
  limit?: number;
  status?: string;
  moduleName?: string;
}): Promise<ApprovalsLoadResult> {
  try {
    const page = await fetchApprovalsPage({
      offset: options?.offset ?? 0,
      limit: options?.limit ?? APPROVALS_PAGE_SIZE,
      status: options?.status,
      moduleName: options?.moduleName,
    });
    return { ok: true, page };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t load approvals from the database." };
  }
}

export type ApprovalsAllLoadResult =
  | { ok: true; requests: ApprovalsPage["requests"] }
  | { ok: false; message: string; hint?: string; requests: ApprovalsPage["requests"] };

/** Load every approval page so the UI can filter and paginate on the client. */
export async function loadAllApprovalsAction(): Promise<ApprovalsAllLoadResult> {
  try {
    const collected: ApprovalsPage["requests"] = [];
    let offset = 0;
    let total = Number.POSITIVE_INFINITY;
    const limit = APPROVALS_PAGE_SIZE;

    while (offset < total) {
      const page = await fetchApprovalsPage({ offset, limit });
      collected.push(...page.requests);
      total = page.total;
      offset += page.requests.length;
      if (page.requests.length === 0) break;
    }

    return { ok: true, requests: collected };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint, requests: [] };
    }
    return {
      ok: false,
      message: "Couldn’t load approvals from the database.",
      requests: [],
    };
  }
}

/** Approve or reject one request via /approve or /reject. */
export async function decideApprovalAction(
  id: string,
  decision: ApprovalDecision,
  note?: string,
): Promise<ApprovalDecideResult> {
  try {
    await decideApproval(id, decision, note);
    return { ok: true };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t update this approval request." };
  }
}

/** Approve or reject many requests via /bulk-approve or /bulk-reject. */
export async function bulkDecideApprovalsAction(
  ids: string[],
  decision: ApprovalDecision,
  note?: string,
): Promise<ApprovalDecideResult> {
  try {
    await bulkDecideApprovals(ids, decision, note);
    return { ok: true };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t update the selected approval requests." };
  }
}

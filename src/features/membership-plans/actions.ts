"use server";

import { unstable_rethrow } from "next/navigation";
import { fetchApprovalsPage } from "@/features/approvals/api";
import { RecurringApiError } from "@/lib/recurringApi";
import {
  fetchConfiguredMembershipPlansPage,
  fetchMembershipPlanRegistryPage,
  submitMembershipPlanInsertApproval,
  submitMembershipPlanUpdateApproval,
} from "./api";
import { friendlyApprovalSubmitError, isDuplicatePendingApproval } from "./approvalErrors";
import { planFromApprovalNewData } from "./storage";
import {
  CONFIGURED_PAGE_SIZE,
  MEMBERSHIP_PLAN_MODULE_NAME,
  REGISTRY_PAGE_SIZE,
  type MembershipPlan,
  type RegistryPage,
} from "./types";

export type RegistryLoadResult =
  | { ok: true; page: RegistryPage }
  | { ok: false; message: string; hint?: string };

export type ApprovalSubmitResult =
  | {
      ok: true;
      submitted: MembershipPlan[];
      /** How many were already waiting in Approvals (treated as success). */
      alreadyPending: number;
    }
  | {
      ok: false;
      message: string;
      hint?: string;
      /** Plans accepted (or already pending) before the failure. */
      submitted: MembershipPlan[];
      alreadyPending: number;
    };

export type PendingMembershipPlansResult =
  | { ok: true; plans: MembershipPlan[] }
  | { ok: false; message: string; hint?: string; plans: MembershipPlan[] };

export type ConfiguredMembershipPlansResult =
  | { ok: true; plans: MembershipPlan[] }
  | { ok: false; message: string; hint?: string; plans: MembershipPlan[] };

/**
 * Approved Membership Plans from
 * GET /membership/v1/recurring/membership-plans/configured
 */
export async function loadConfiguredMembershipPlansAction(): Promise<ConfiguredMembershipPlansResult> {
  try {
    const collected: MembershipPlan[] = [];
    let offset = 0;
    let total = Number.POSITIVE_INFINITY;
    const limit = CONFIGURED_PAGE_SIZE;

    while (offset < total) {
      const page = await fetchConfiguredMembershipPlansPage({ offset, limit });
      collected.push(...page.plans);
      total = page.total;
      offset += page.plans.length;
      if (page.plans.length === 0) break;
    }

    return { ok: true, plans: collected };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint, plans: [] };
    }
    return {
      ok: false,
      message: "Couldn’t load configured Membership Plans.",
      plans: [],
    };
  }
}

/** Load one page of packages from the membership-plans registry for the Add Plan picker. */
export async function loadPlanRegistryAction(options?: {
  offset?: number;
  limit?: number;
  search?: string;
}): Promise<RegistryLoadResult> {
  try {
    const page = await fetchMembershipPlanRegistryPage({
      offset: options?.offset ?? 0,
      limit: options?.limit ?? REGISTRY_PAGE_SIZE,
      search: options?.search,
    });
    return { ok: true, page };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t load membership plans from the database." };
  }
}

/**
 * Pending Membership Plan approvals from
 * GET /approvals?status=pending&module_name=Membership Plan
 */
export async function loadPendingMembershipPlanApprovalsAction(): Promise<PendingMembershipPlansResult> {
  try {
    const collected: MembershipPlan[] = [];
    let offset = 0;
    let total = Number.POSITIVE_INFINITY;
    const limit = 25;

    while (offset < total) {
      const page = await fetchApprovalsPage({
        offset,
        limit,
        status: "pending",
        moduleName: MEMBERSHIP_PLAN_MODULE_NAME,
      });
      total = page.total;
      for (const request of page.requests) {
        if (!request.newData) continue;
        const plan = planFromApprovalNewData(request.newData, {
          approvalId: request.id,
          dataKey: request.dataKey,
          note: request.note,
        });
        if (plan) collected.push(plan);
      }
      offset += page.requests.length;
      if (page.requests.length === 0) break;
    }

    return { ok: true, plans: collected };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint, plans: [] };
    }
    return {
      ok: false,
      message: "Couldn’t load pending Membership Plan approvals.",
      plans: [],
    };
  }
}

/**
 * Submit one or more Membership Plans as insert approvals.
 * Duplicate pending approvals are treated as already submitted so the UI can stay in sync.
 */
export async function submitMembershipPlanInsertApprovalsAction(
  plans: MembershipPlan[],
): Promise<ApprovalSubmitResult> {
  const submitted: MembershipPlan[] = [];
  let alreadyPending = 0;

  try {
    for (const plan of plans) {
      try {
        await submitMembershipPlanInsertApproval(plan, plan.note || undefined);
        submitted.push(plan);
      } catch (error) {
        unstable_rethrow(error);
        if (
          error instanceof RecurringApiError &&
          isDuplicatePendingApproval(error.message)
        ) {
          // Already waiting in Approvals — keep it on the Membership Plans list.
          submitted.push(plan);
          alreadyPending += 1;
          continue;
        }
        throw error;
      }
    }
    return { ok: true, submitted, alreadyPending };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return {
        ok: false,
        message: friendlyApprovalSubmitError(error.message),
        hint: error.hint,
        submitted,
        alreadyPending,
      };
    }
    return {
      ok: false,
      message: "Couldn’t submit the plan(s) for approval.",
      submitted,
      alreadyPending,
    };
  }
}

export type ApprovalUpdateResult =
  | { ok: true; alreadyPending?: boolean }
  | { ok: false; message: string; hint?: string };

/**
 * Submit a Membership Plan update approval (old_data + new_data).
 * Duplicate pending is treated as already submitted.
 */
export async function submitMembershipPlanUpdateApprovalAction(
  previous: MembershipPlan,
  next: MembershipPlan,
  note?: string,
): Promise<ApprovalUpdateResult> {
  try {
    await submitMembershipPlanUpdateApproval(previous, next, note);
    return { ok: true };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError && isDuplicatePendingApproval(error.message)) {
      return { ok: true, alreadyPending: true };
    }
    if (error instanceof RecurringApiError) {
      return {
        ok: false,
        message: friendlyApprovalSubmitError(error.message),
        hint: error.hint,
      };
    }
    return { ok: false, message: "Couldn’t submit this plan update for approval." };
  }
}

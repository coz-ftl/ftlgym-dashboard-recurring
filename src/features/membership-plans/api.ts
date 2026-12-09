import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type {
  ApprovalMutationResponse,
  ConfiguredMembershipPlanApi,
  ConfiguredMembershipPlansListResponse,
  ConfiguredMembershipPlansPage,
  MembershipPlan,
  MembershipPlanApi,
  MembershipPlanApprovalInsertPayload,
  MembershipPlanApprovalUpdatePayload,
  MembershipPlansListResponse,
  MembershipPlanTableRow,
  MembershipPlanType,
  RegistryPage,
  RegistryPlan,
} from "./types";
import {
  CONFIGURED_PAGE_SIZE,
  MEMBERSHIP_PLAN_MODULE_NAME,
  MEMBERSHIP_PLAN_TABLE_NAME,
  REGISTRY_PAGE_SIZE,
} from "./types";
import { asProtectionDuration } from "./storage";

/** UI plan → snake_case row for approval new_data / table binding. */
export function toMembershipPlanTableRow(plan: MembershipPlan): MembershipPlanTableRow {
  return {
    package_id: plan.packageId,
    name: plan.name,
    code: plan.code,
    type: plan.type,
    price: plan.price,
    autopay_enabled: plan.autopayEnabled,
    protection_enabled: plan.protectionEnabled,
    protection_duration_per_month: plan.protectionDuration,
  };
}

const APPROVALS_PATH = "/membership/v1/recurring/approvals";
const CONFIGURED_PATH = "/membership/v1/recurring/membership-plans/configured";

function inferType(plan: MembershipPlanApi): MembershipPlanType {
  const text = `${plan.package_code} ${plan.package_title} ${plan.membership_type_name}`.toUpperCase();
  if (text.includes("ULT") || text.includes("ULTRA")) return "Ultra";
  return "Blue";
}

function asPlanType(value: unknown): MembershipPlanType {
  return String(value ?? "").toLowerCase().includes("ultra") ? "Ultra" : "Blue";
}

/** Approved/configured plan row → UI MembershipPlan (Active). */
export function toConfiguredMembershipPlan(row: ConfiguredMembershipPlanApi): MembershipPlan | null {
  const packageId = String(row.package_id ?? "").trim();
  if (!packageId) return null;
  const code = String(row.code ?? packageId).trim() || packageId;
  const name = String(row.name ?? code).trim() || code;
  const duration =
    row.protection_duration_per_month !== undefined && row.protection_duration_per_month !== null
      ? row.protection_duration_per_month
      : row.protection_duration;
  const tableId = row.id != null && String(row.id) !== "" ? String(row.id) : undefined;
  return {
    packageId,
    name,
    code,
    type: asPlanType(row.type),
    price: Number(row.price) || 0,
    autopayEnabled: row.autopay_enabled !== false,
    protectionEnabled: row.protection_enabled !== false,
    protectionDuration: asProtectionDuration(duration),
    status: "Active",
    note: "",
    ...(tableId ? { tableId } : {}),
  };
}

function toRegistryPlan(plan: MembershipPlanApi): RegistryPlan {
  return {
    packageId: String(plan.package_id),
    code: plan.package_code?.trim() || String(plan.package_id),
    title: plan.package_title?.trim() || plan.package_code?.trim() || "Untitled",
    description: plan.package_description?.trim() || plan.membership_type_name?.trim() || "",
    membershipTypeName: plan.membership_type_name?.trim() || "",
    groupTitle: plan.group_title?.trim() || "",
    price: Number(plan.price) || 0,
    type: inferType(plan),
  };
}

/** One page of packages from the membership-plans registry. */
export async function fetchMembershipPlanRegistryPage(options?: {
  offset?: number;
  limit?: number;
  /** Sent as `search` — filters the registry on the server before paging. */
  search?: string;
}): Promise<RegistryPage> {
  const offset = Math.max(0, options?.offset ?? 0);
  const limit = Math.max(1, options?.limit ?? REGISTRY_PAGE_SIZE);
  const search = options?.search?.trim() ?? "";
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  });
  if (search) params.set("search", search);
  const path = `/membership/v1/recurring/membership-plans?${params.toString()}`;

  const body = await callApi<MembershipPlansListResponse>(path);
  if (!body) throw new RecurringApiError("The API could not find the membership plan registry (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
  }

  const plans = body.data.map(toRegistryPlan);
  const total = Number(body.meta?.total);
  return {
    plans,
    total: Number.isFinite(total) && total >= 0 ? total : offset + plans.length,
    offset,
    limit,
  };
}

/** One page of approved Membership Plans from ms_param_recurring_membership_plan. */
export async function fetchConfiguredMembershipPlansPage(options?: {
  offset?: number;
  limit?: number;
}): Promise<ConfiguredMembershipPlansPage> {
  const offset = Math.max(0, options?.offset ?? 0);
  const limit = Math.max(1, options?.limit ?? CONFIGURED_PAGE_SIZE);
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  });

  const body = await callApi<ConfiguredMembershipPlansListResponse>(
    `${CONFIGURED_PATH}?${params.toString()}`,
  );
  if (!body) {
    throw new RecurringApiError("The API could not find configured membership plans (HTTP 404).");
  }

  const rows = Array.isArray(body.data) ? body.data : [];
  const plans = rows
    .map(toConfiguredMembershipPlan)
    .filter((p): p is MembershipPlan => p !== null);
  const totalRaw = Number(body.meta?.total);
  const total = Number.isFinite(totalRaw) && totalRaw >= 0 ? totalRaw : offset + plans.length;

  return { plans, total, offset, limit };
}

/** Submit a Membership Plan insert for approval. */
export async function submitMembershipPlanInsertApproval(
  plan: MembershipPlan,
  note?: string,
): Promise<void> {
  const payload: MembershipPlanApprovalInsertPayload = {
    approval_type: "insert",
    module_name: MEMBERSHIP_PLAN_MODULE_NAME,
    table_name: MEMBERSHIP_PLAN_TABLE_NAME,
    data_key: plan.packageId,
    new_data: toMembershipPlanTableRow(plan),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<ApprovalMutationResponse>(APPROVALS_PATH, { body: payload });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
}

/** Submit a Membership Plan update for approval. */
export async function submitMembershipPlanUpdateApproval(
  previous: MembershipPlan,
  next: MembershipPlan,
  note?: string,
): Promise<void> {
  const tableId = previous.tableId?.trim() || next.tableId?.trim();
  if (!tableId) {
    throw new RecurringApiError(
      "This plan is missing its database id (table_id), so the update can’t be submitted.",
      "Reload Membership Plans and try again.",
    );
  }

  const payload: MembershipPlanApprovalUpdatePayload = {
    approval_type: "update",
    module_name: MEMBERSHIP_PLAN_MODULE_NAME,
    table_name: MEMBERSHIP_PLAN_TABLE_NAME,
    table_id: /^\d+$/.test(tableId) ? Number(tableId) : tableId,
    data_key: next.packageId,
    old_data: toMembershipPlanTableRow(previous),
    new_data: toMembershipPlanTableRow(next),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<ApprovalMutationResponse>(APPROVALS_PATH, { body: payload });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
}

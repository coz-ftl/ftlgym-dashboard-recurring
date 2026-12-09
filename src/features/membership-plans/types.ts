/**
 * Membership Plans — AutoPay plans shown in the Stride App, plus the package registry used when adding one.
 * Only plan details and AutoPay / price protection are configurable here; price and clubs come from the registry.
 */

/** Default page size for the Add Plan registry picker. */
export const REGISTRY_PAGE_SIZE = 10;

export type PlanStatus = "Active" | "Scheduled" | "Pending Approval" | "Inactive" | "Draft";
export type MembershipPlanType = "Blue" | "Ultra";
/** Protection length in months (stored/sent as a number, e.g. 36). */
export type ProtectionDuration = 12 | 24 | 36;

/** One package from GET /membership/v1/recurring/membership-plans (snake_case from the API). */
export type MembershipPlanApi = {
  membership_type_name: string;
  division_name: string;
  group_title: string;
  group_description: string;
  category_type: number;
  billing_interval_months: number;
  package_id: number;
  package_code: string;
  package_title: string;
  package_description: string;
  price: number;
};

export type MembershipPlansListResponse = {
  status: boolean;
  message: string;
  data: MembershipPlanApi[];
  meta?: {
    total?: number | null;
    offset?: number | null;
    limit?: number | null;
  };
};

/** Default page size for configured (approved) Membership Plans. */
export const CONFIGURED_PAGE_SIZE = 25;

/**
 * One row from GET /membership/v1/recurring/membership-plans/configured
 * (approved rows in ms_param_recurring_membership_plan).
 */
export type ConfiguredMembershipPlanApi = {
  id: number | string;
  package_id: string | number;
  name?: string | null;
  code?: string | null;
  type?: string | null;
  price?: number | null;
  autopay_enabled?: boolean | null;
  protection_enabled?: boolean | null;
  protection_duration_per_month?: number | string | null;
  /** @deprecated older payloads used protection_duration ("36 months"). */
  protection_duration?: number | string | null;
  created_by?: string | number | null;
  created_at?: string | null;
  approved_by?: string | number | null;
  approved_at?: string | null;
  created_by_name?: string | null;
  approved_by_name?: string | null;
};

export type ConfiguredMembershipPlansListResponse = {
  status: boolean;
  message: string;
  data: ConfiguredMembershipPlanApi[] | null;
  error_code?: string | null;
  meta?: {
    total?: number | null;
    total_record?: number | null;
    page?: number | null;
    per_page?: number | null;
    offset?: number | null;
    limit?: number | null;
  } | null;
  timestamp?: string | null;
};

export type ConfiguredMembershipPlansPage = {
  plans: MembershipPlan[];
  total: number;
  offset: number;
  limit: number;
};

/** One package from the registry, shaped for the Add Plan picker. */
export type RegistryPlan = {
  packageId: string;
  code: string;
  title: string;
  description: string;
  membershipTypeName: string;
  groupTitle: string;
  price: number;
  type: MembershipPlanType;
};

/** One page of registry packages for the Add Plan picker. */
export type RegistryPage = {
  plans: RegistryPlan[];
  total: number;
  offset: number;
  limit: number;
};

/** One AutoPay plan on the Membership Plans page. Keyed by packageId only. */
export type MembershipPlan = {
  packageId: string;
  name: string;
  code: string;
  type: MembershipPlanType;
  /** Monthly price from the registry (not editable on this page). */
  price: number;
  autopayEnabled: boolean;
  protectionEnabled: boolean;
  protectionDuration: ProtectionDuration;
  status: PlanStatus;
  note: string;
  /**
   * Row id in ms_param_recurring_membership_plan (from configured API `id`).
   * Required for update/delete approvals as `table_id`.
   */
  tableId?: string;
  /** Pending approval row id from GET /approvals (when status is Pending Approval). */
  approvalId?: string;
};

export type PlanFilters = {
  query: string;
  type: "all" | MembershipPlanType;
  status: "all" | PlanStatus;
  protection: "all" | "on" | "off";
};

/** Approvals API — Membership Plan module constants. */
export const MEMBERSHIP_PLAN_MODULE_NAME = "Membership Plan";
export const MEMBERSHIP_PLAN_TABLE_NAME = "ms_param_recurring_membership_plan";

export type ApprovalType = "insert" | "update" | "delete";

/**
 * Membership plan row as stored in approval new_data / old_data (snake_case table columns).
 */
export type MembershipPlanTableRow = {
  package_id: string;
  name: string;
  code: string;
  type: MembershipPlanType;
  price: number;
  autopay_enabled: boolean;
  protection_enabled: boolean;
  protection_duration_per_month: ProtectionDuration;
};

/** Payload for POST /membership/v1/recurring/approvals (insert a Membership Plan). */
export type MembershipPlanApprovalInsertPayload = {
  approval_type: "insert";
  module_name: typeof MEMBERSHIP_PLAN_MODULE_NAME;
  table_name: typeof MEMBERSHIP_PLAN_TABLE_NAME;
  /** Business key for the row — package id for membership plans. */
  data_key: string;
  new_data: MembershipPlanTableRow;
  note?: string;
};

/** Payload for POST /membership/v1/recurring/approvals (update a Membership Plan). */
export type MembershipPlanApprovalUpdatePayload = {
  approval_type: "update";
  module_name: typeof MEMBERSHIP_PLAN_MODULE_NAME;
  table_name: typeof MEMBERSHIP_PLAN_TABLE_NAME;
  /** Primary key of the configured row (ms_param_recurring_membership_plan.id). */
  table_id: string | number;
  data_key: string;
  old_data: MembershipPlanTableRow;
  new_data: MembershipPlanTableRow;
  note?: string;
};

export type ApprovalMutationResponse = {
  status: boolean;
  message: string;
};

import type { BillingRules, DailyRateBasis, Rounding } from "./rules";

/** Approvals API — Billing Rules module constants. */
export const BILLING_RULES_MODULE_NAME = "Billing Rules";
export const BILLING_RULES_TABLE_NAME = "param_recurring_billing_rules";
/** Singleton business key for the billing-rules row. */
export const BILLING_RULES_DATA_KEY = "default";

/**
 * Billing rules keys sent in approval new_data / old_data.
 * Only fields editable on the Billing Rules page.
 */
export type BillingRulesTableRow = {
  proration_enabled: boolean;
  daily_rate_basis: DailyRateBasis;
  rounding: Rounding;
};

export type BillingRulesApprovalInsertPayload = {
  approval_type: "insert";
  module_name: typeof BILLING_RULES_MODULE_NAME;
  table_name: typeof BILLING_RULES_TABLE_NAME;
  data_key: typeof BILLING_RULES_DATA_KEY;
  new_data: BillingRulesTableRow;
  note?: string;
};

export type BillingRulesApprovalUpdatePayload = {
  approval_type: "update";
  module_name: typeof BILLING_RULES_MODULE_NAME;
  table_name: typeof BILLING_RULES_TABLE_NAME;
  table_id: string | number;
  data_key: typeof BILLING_RULES_DATA_KEY;
  old_data: BillingRulesTableRow;
  new_data: BillingRulesTableRow;
  note?: string;
};

export type BillingRulesApprovalMutationResponse = {
  status: boolean;
  message: string;
};

/** UI rules → approval keys only. */
export function toBillingRulesTableRow(rules: BillingRules): BillingRulesTableRow {
  return {
    proration_enabled: rules.prorationEnabled,
    daily_rate_basis: rules.dailyRateBasis,
    rounding: rules.rounding,
  };
}

function asDailyRateBasis(value: unknown, fallback: DailyRateBasis): DailyRateBasis {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "dim" || raw === "d30") return raw;
  return fallback;
}

function asRounding(value: unknown, fallback: Rounding): Rounding {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "r100" || raw === "r1000" || raw === "none") return raw;
  return fallback;
}

/** Configured / approval row → UI BillingRules (keeps runDay from fallback). */
export function billingRulesFromTableRow(
  data: Record<string, unknown>,
  fallback: BillingRules,
): BillingRules {
  return {
    runDay: fallback.runDay,
    prorationEnabled:
      data.proration_enabled !== undefined
        ? data.proration_enabled !== false
        : data.prorationEnabled !== undefined
          ? data.prorationEnabled !== false
          : fallback.prorationEnabled,
    dailyRateBasis: asDailyRateBasis(
      data.daily_rate_basis ?? data.dailyRateBasis,
      fallback.dailyRateBasis,
    ),
    rounding: asRounding(data.rounding, fallback.rounding),
  };
}

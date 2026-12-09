import "server-only";
import {
  configuredRowId,
  unwrapConfiguredRows,
  type ConfiguredListResponse,
  type ConfiguredRowResponse,
} from "@/lib/configuredSingleton";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import { DEFAULT_BILLING_RULES, type BillingRules } from "./rules";
import {
  BILLING_RULES_DATA_KEY,
  BILLING_RULES_MODULE_NAME,
  BILLING_RULES_TABLE_NAME,
  billingRulesFromTableRow,
  toBillingRulesTableRow,
  type BillingRulesApprovalInsertPayload,
  type BillingRulesApprovalMutationResponse,
  type BillingRulesApprovalUpdatePayload,
} from "./approvalTypes";

const APPROVALS_PATH = "/membership/v1/recurring/approvals";
const CONFIGURED_PATH = "/membership/v1/recurring/billing-rules/configured";

export type ConfiguredBillingRulesRow = Record<string, unknown> & {
  id?: number | string | null;
};

export type ConfiguredBillingRulesResult = {
  rules: BillingRules;
  tableId: string;
};

function toConfiguredBilling(row: ConfiguredBillingRulesRow): ConfiguredBillingRulesResult | null {
  const tableId = configuredRowId(row);
  if (!tableId) return null;
  return {
    tableId,
    rules: billingRulesFromTableRow(row, DEFAULT_BILLING_RULES),
  };
}

/** GET /membership/v1/recurring/billing-rules/configured */
export async function fetchConfiguredBillingRulesList(): Promise<ConfiguredBillingRulesResult | null> {
  const body = await callApi<ConfiguredListResponse<ConfiguredBillingRulesRow>>(
    `${CONFIGURED_PATH}?offset=0&limit=25`,
  );
  if (!body) {
    throw new RecurringApiError("The API could not find configured billing rules (HTTP 404).");
  }
  for (const row of unwrapConfiguredRows(body.data)) {
    const mapped = toConfiguredBilling(row);
    if (mapped) return mapped;
  }
  return null;
}

/** GET /membership/v1/recurring/billing-rules/configured/{row_id} */
export async function fetchConfiguredBillingRulesById(
  rowId: string,
): Promise<ConfiguredBillingRulesResult | null> {
  const id = rowId.trim();
  if (!id) return null;
  const body = await callApi<ConfiguredRowResponse<ConfiguredBillingRulesRow>>(
    `${CONFIGURED_PATH}/${encodeURIComponent(id)}`,
  );
  if (!body?.data) return null;
  return toConfiguredBilling(body.data);
}

export async function fetchConfiguredBillingRules(
  preferredRowId?: string,
): Promise<ConfiguredBillingRulesResult | null> {
  const preferred = preferredRowId?.trim();
  if (preferred) {
    const byId = await fetchConfiguredBillingRulesById(preferred);
    if (byId) return byId;
  }
  return fetchConfiguredBillingRulesList();
}

/** Submit a Billing Rules insert for approval. */
export async function submitBillingRulesInsertApproval(
  rules: BillingRules,
  note?: string,
): Promise<void> {
  const payload: BillingRulesApprovalInsertPayload = {
    approval_type: "insert",
    module_name: BILLING_RULES_MODULE_NAME,
    table_name: BILLING_RULES_TABLE_NAME,
    data_key: BILLING_RULES_DATA_KEY,
    new_data: toBillingRulesTableRow(rules),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<BillingRulesApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
}

/** Submit a Billing Rules update for approval. */
export async function submitBillingRulesUpdateApproval(
  previous: BillingRules,
  next: BillingRules,
  tableId: string,
  note?: string,
): Promise<void> {
  const id = tableId.trim();
  if (!id) {
    throw new RecurringApiError(
      "Billing Rules is missing its database id (table_id), so the update can't be submitted.",
    );
  }

  const payload: BillingRulesApprovalUpdatePayload = {
    approval_type: "update",
    module_name: BILLING_RULES_MODULE_NAME,
    table_name: BILLING_RULES_TABLE_NAME,
    table_id: /^\d+$/.test(id) ? Number(id) : id,
    data_key: BILLING_RULES_DATA_KEY,
    old_data: toBillingRulesTableRow(previous),
    new_data: toBillingRulesTableRow(next),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<BillingRulesApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
}

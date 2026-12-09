import "server-only";
import {
  configuredRowId,
  unwrapConfiguredRows,
  type ConfiguredListResponse,
  type ConfiguredRowResponse,
} from "@/lib/configuredSingleton";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import { DEFAULT_RECOVERY_RULES, type RecoveryRules } from "./rules";
import {
  RECOVERY_RULES_DATA_KEY,
  RECOVERY_RULES_MODULE_NAME,
  RECOVERY_RULES_TABLE_NAME,
  recoveryRulesFromTableRow,
  toRecoveryRulesTableRow,
  type RecoveryRulesApprovalInsertPayload,
  type RecoveryRulesApprovalMutationResponse,
  type RecoveryRulesApprovalUpdatePayload,
} from "./approvalTypes";

const APPROVALS_PATH = "/membership/v1/recurring/approvals";
const CONFIGURED_PATH = "/membership/v1/recurring/recovery-rules/configured";

export type ConfiguredRecoveryRulesRow = Record<string, unknown> & {
  id?: number | string | null;
};

export type ConfiguredRecoveryRulesResult = {
  rules: RecoveryRules;
  tableId: string;
};

function toConfiguredRecovery(
  row: ConfiguredRecoveryRulesRow,
): ConfiguredRecoveryRulesResult | null {
  const tableId = configuredRowId(row);
  if (!tableId) return null;
  return {
    tableId,
    rules: recoveryRulesFromTableRow(row, DEFAULT_RECOVERY_RULES),
  };
}

/** GET /membership/v1/recurring/recovery-rules/configured */
export async function fetchConfiguredRecoveryRulesList(): Promise<ConfiguredRecoveryRulesResult | null> {
  const body = await callApi<ConfiguredListResponse<ConfiguredRecoveryRulesRow>>(
    `${CONFIGURED_PATH}?offset=0&limit=25`,
  );
  if (!body) {
    throw new RecurringApiError("The API could not find configured recovery rules (HTTP 404).");
  }
  for (const row of unwrapConfiguredRows(body.data)) {
    const mapped = toConfiguredRecovery(row);
    if (mapped) return mapped;
  }
  return null;
}

/** GET /membership/v1/recurring/recovery-rules/configured/{row_id} */
export async function fetchConfiguredRecoveryRulesById(
  rowId: string,
): Promise<ConfiguredRecoveryRulesResult | null> {
  const id = rowId.trim();
  if (!id) return null;
  const body = await callApi<ConfiguredRowResponse<ConfiguredRecoveryRulesRow>>(
    `${CONFIGURED_PATH}/${encodeURIComponent(id)}`,
  );
  if (!body?.data) return null;
  return toConfiguredRecovery(body.data);
}

/**
 * Prefer row by id when known; otherwise first list row.
 * Returns null when nothing is configured yet.
 */
export async function fetchConfiguredRecoveryRules(
  preferredRowId?: string,
): Promise<ConfiguredRecoveryRulesResult | null> {
  const preferred = preferredRowId?.trim();
  if (preferred) {
    const byId = await fetchConfiguredRecoveryRulesById(preferred);
    if (byId) return byId;
  }
  return fetchConfiguredRecoveryRulesList();
}

/** Submit a Recovery Rules insert for approval (first-time row). */
export async function submitRecoveryRulesInsertApproval(
  rules: RecoveryRules,
  note?: string,
): Promise<void> {
  const payload: RecoveryRulesApprovalInsertPayload = {
    approval_type: "insert",
    module_name: RECOVERY_RULES_MODULE_NAME,
    table_name: RECOVERY_RULES_TABLE_NAME,
    data_key: RECOVERY_RULES_DATA_KEY,
    new_data: toRecoveryRulesTableRow(rules),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<RecoveryRulesApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
}

/** Submit a Recovery Rules update for approval. */
export async function submitRecoveryRulesUpdateApproval(
  previous: RecoveryRules,
  next: RecoveryRules,
  tableId: string,
  note?: string,
): Promise<void> {
  const id = tableId.trim();
  if (!id) {
    throw new RecurringApiError(
      "Recovery Rules is missing its database id (table_id), so the update can’t be submitted.",
      "Reload Recovery Rules after the first approval is completed, then try again.",
    );
  }

  const payload: RecoveryRulesApprovalUpdatePayload = {
    approval_type: "update",
    module_name: RECOVERY_RULES_MODULE_NAME,
    table_name: RECOVERY_RULES_TABLE_NAME,
    table_id: /^\d+$/.test(id) ? Number(id) : id,
    data_key: RECOVERY_RULES_DATA_KEY,
    old_data: toRecoveryRulesTableRow(previous),
    new_data: toRecoveryRulesTableRow(next),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<RecoveryRulesApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
}

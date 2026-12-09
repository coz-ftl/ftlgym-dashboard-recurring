import "server-only";
import {
  configuredRowId,
  unwrapConfiguredRows,
  type ConfiguredListResponse,
  type ConfiguredRowResponse,
} from "@/lib/configuredSingleton";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import { DEFAULT_CANCELLATION_SETTINGS, type CancellationSettings } from "./rules";
import {
  CANCELLATION_RULES_DATA_KEY,
  CANCELLATION_RULES_MODULE_NAME,
  CANCELLATION_RULES_TABLE_NAME,
  cancellationRulesFromTableRow,
  toCancellationRulesTableRow,
  type CancellationRulesApprovalInsertPayload,
  type CancellationRulesApprovalMutationResponse,
  type CancellationRulesApprovalUpdatePayload,
} from "./approvalTypes";

const APPROVALS_PATH = "/membership/v1/recurring/approvals";
const CONFIGURED_PATH = "/membership/v1/recurring/cancel-rules/configured";

export type ConfiguredCancellationRulesRow = Record<string, unknown> & {
  id?: number | string | null;
};

export type ConfiguredCancellationRulesResult = {
  settings: CancellationSettings;
  tableId: string;
};

function toConfiguredCancellation(
  row: ConfiguredCancellationRulesRow,
): ConfiguredCancellationRulesResult | null {
  const tableId = configuredRowId(row);
  if (!tableId) return null;
  return {
    tableId,
    settings: cancellationRulesFromTableRow(row, DEFAULT_CANCELLATION_SETTINGS),
  };
}

/** GET /membership/v1/recurring/cancel-rules/configured */
export async function fetchConfiguredCancellationRulesList(): Promise<ConfiguredCancellationRulesResult | null> {
  const body = await callApi<ConfiguredListResponse<ConfiguredCancellationRulesRow>>(
    `${CONFIGURED_PATH}?offset=0&limit=25`,
  );
  if (!body) {
    throw new RecurringApiError("The API could not find configured cancel rules (HTTP 404).");
  }
  for (const row of unwrapConfiguredRows(body.data)) {
    const mapped = toConfiguredCancellation(row);
    if (mapped) return mapped;
  }
  return null;
}

/** GET /membership/v1/recurring/cancel-rules/configured/{row_id} */
export async function fetchConfiguredCancellationRulesById(
  rowId: string,
): Promise<ConfiguredCancellationRulesResult | null> {
  const id = rowId.trim();
  if (!id) return null;
  const body = await callApi<ConfiguredRowResponse<ConfiguredCancellationRulesRow>>(
    `${CONFIGURED_PATH}/${encodeURIComponent(id)}`,
  );
  if (!body?.data) return null;
  return toConfiguredCancellation(body.data);
}

export async function fetchConfiguredCancellationRules(
  preferredRowId?: string,
): Promise<ConfiguredCancellationRulesResult | null> {
  const preferred = preferredRowId?.trim();
  if (preferred) {
    const byId = await fetchConfiguredCancellationRulesById(preferred);
    if (byId) return byId;
  }
  return fetchConfiguredCancellationRulesList();
}

function approvalIdFromResponse(
  body: CancellationRulesApprovalMutationResponse,
): string | undefined {
  const id = body.data?.id;
  return id != null && String(id) !== "" ? String(id) : undefined;
}

/** Submit a Cancellation Rules insert for approval. */
export async function submitCancellationRulesInsertApproval(
  settings: CancellationSettings,
  note?: string,
): Promise<{ approvalId?: string }> {
  const payload: CancellationRulesApprovalInsertPayload = {
    approval_type: "insert",
    module_name: CANCELLATION_RULES_MODULE_NAME,
    table_name: CANCELLATION_RULES_TABLE_NAME,
    data_key: CANCELLATION_RULES_DATA_KEY,
    new_data: toCancellationRulesTableRow(settings),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<CancellationRulesApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
  return { approvalId: approvalIdFromResponse(body) };
}

/** Submit a Cancellation Rules update for approval. */
export async function submitCancellationRulesUpdateApproval(
  previous: CancellationSettings,
  next: CancellationSettings,
  tableId: string,
  note?: string,
): Promise<{ approvalId?: string }> {
  const id = tableId.trim();
  if (!id) {
    throw new RecurringApiError(
      "Cancellation Rules is missing its database id (table_id), so the update can’t be submitted.",
    );
  }

  const payload: CancellationRulesApprovalUpdatePayload = {
    approval_type: "update",
    module_name: CANCELLATION_RULES_MODULE_NAME,
    table_name: CANCELLATION_RULES_TABLE_NAME,
    table_id: /^\d+$/.test(id) ? Number(id) : id,
    data_key: CANCELLATION_RULES_DATA_KEY,
    old_data: toCancellationRulesTableRow(previous),
    new_data: toCancellationRulesTableRow(next),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<CancellationRulesApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
  return { approvalId: approvalIdFromResponse(body) };
}

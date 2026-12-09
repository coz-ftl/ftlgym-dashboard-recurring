import "server-only";
import {
  configuredRowId,
  unwrapConfiguredRows,
  type ConfiguredListResponse,
  type ConfiguredRowResponse,
} from "@/lib/configuredSingleton";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import { DEFAULT_PRICE_PROTECTION_SETTINGS, type PriceProtectionSettings } from "./rules";
import {
  PRICE_PROTECTION_DATA_KEY,
  PRICE_PROTECTION_MODULE_NAME,
  PRICE_PROTECTION_TABLE_NAME,
  priceProtectionFromTableRow,
  toPriceProtectionTableRow,
  type PriceProtectionApprovalInsertPayload,
  type PriceProtectionApprovalMutationResponse,
  type PriceProtectionApprovalUpdatePayload,
} from "./approvalTypes";

const APPROVALS_PATH = "/membership/v1/recurring/approvals";
const CONFIGURED_PATH = "/membership/v1/recurring/price-protection/configured";

export type ConfiguredPriceProtectionRow = Record<string, unknown> & {
  id?: number | string | null;
};

export type ConfiguredPriceProtectionResult = {
  settings: PriceProtectionSettings;
  tableId: string;
};

function toConfiguredPriceProtection(
  row: ConfiguredPriceProtectionRow,
): ConfiguredPriceProtectionResult | null {
  const tableId = configuredRowId(row);
  if (!tableId) return null;
  return {
    tableId,
    settings: priceProtectionFromTableRow(row, DEFAULT_PRICE_PROTECTION_SETTINGS),
  };
}

/** GET /membership/v1/recurring/price-protection/configured */
export async function fetchConfiguredPriceProtectionList(): Promise<ConfiguredPriceProtectionResult | null> {
  const body = await callApi<ConfiguredListResponse<ConfiguredPriceProtectionRow>>(
    `${CONFIGURED_PATH}?offset=0&limit=25`,
  );
  if (!body) {
    throw new RecurringApiError("The API could not find configured price protection (HTTP 404).");
  }
  for (const row of unwrapConfiguredRows(body.data)) {
    const mapped = toConfiguredPriceProtection(row);
    if (mapped) return mapped;
  }
  return null;
}

/** GET /membership/v1/recurring/price-protection/configured/{row_id} */
export async function fetchConfiguredPriceProtectionById(
  rowId: string,
): Promise<ConfiguredPriceProtectionResult | null> {
  const id = rowId.trim();
  if (!id) return null;
  const body = await callApi<ConfiguredRowResponse<ConfiguredPriceProtectionRow>>(
    `${CONFIGURED_PATH}/${encodeURIComponent(id)}`,
  );
  if (!body?.data) return null;
  return toConfiguredPriceProtection(body.data);
}

export async function fetchConfiguredPriceProtection(
  preferredRowId?: string,
): Promise<ConfiguredPriceProtectionResult | null> {
  const preferred = preferredRowId?.trim();
  if (preferred) {
    const byId = await fetchConfiguredPriceProtectionById(preferred);
    if (byId) return byId;
  }
  return fetchConfiguredPriceProtectionList();
}

function approvalIdFromResponse(
  body: PriceProtectionApprovalMutationResponse,
): string | undefined {
  const id = body.data?.id;
  return id != null && String(id) !== "" ? String(id) : undefined;
}

/** Submit a Price Protection insert for approval. */
export async function submitPriceProtectionInsertApproval(
  settings: PriceProtectionSettings,
  note?: string,
): Promise<{ approvalId?: string }> {
  const payload: PriceProtectionApprovalInsertPayload = {
    approval_type: "insert",
    module_name: PRICE_PROTECTION_MODULE_NAME,
    table_name: PRICE_PROTECTION_TABLE_NAME,
    data_key: PRICE_PROTECTION_DATA_KEY,
    new_data: toPriceProtectionTableRow(settings),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<PriceProtectionApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
  return { approvalId: approvalIdFromResponse(body) };
}

/** Submit a Price Protection update for approval. */
export async function submitPriceProtectionUpdateApproval(
  previous: PriceProtectionSettings,
  next: PriceProtectionSettings,
  tableId: string,
  note?: string,
): Promise<{ approvalId?: string }> {
  const id = tableId.trim();
  if (!id) {
    throw new RecurringApiError(
      "Price Protection is missing its database id (table_id), so the update can’t be submitted.",
    );
  }

  const payload: PriceProtectionApprovalUpdatePayload = {
    approval_type: "update",
    module_name: PRICE_PROTECTION_MODULE_NAME,
    table_name: PRICE_PROTECTION_TABLE_NAME,
    table_id: /^\d+$/.test(id) ? Number(id) : id,
    data_key: PRICE_PROTECTION_DATA_KEY,
    old_data: toPriceProtectionTableRow(previous),
    new_data: toPriceProtectionTableRow(next),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<PriceProtectionApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
  return { approvalId: approvalIdFromResponse(body) };
}

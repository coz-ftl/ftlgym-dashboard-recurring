import "server-only";
import {
  configuredRowId,
  unwrapConfiguredRows,
  type ConfiguredListResponse,
  type ConfiguredRowResponse,
} from "@/lib/configuredSingleton";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import { DEFAULT_ELIGIBILITY_SETTINGS, type EligibilitySettings } from "./rules";
import {
  MEMBER_ELIGIBILITY_DATA_KEY,
  MEMBER_ELIGIBILITY_MODULE_NAME,
  MEMBER_ELIGIBILITY_TABLE_NAME,
  memberEligibilityFromTableRow,
  toMemberEligibilityTableRow,
  type MemberEligibilityApprovalInsertPayload,
  type MemberEligibilityApprovalMutationResponse,
  type MemberEligibilityApprovalUpdatePayload,
} from "./approvalTypes";

const APPROVALS_PATH = "/membership/v1/recurring/approvals";
const CONFIGURED_PATH = "/membership/v1/recurring/member-eligibility/configured";

export type ConfiguredMemberEligibilityRow = Record<string, unknown> & {
  id?: number | string | null;
};

export type ConfiguredMemberEligibilityResult = {
  settings: EligibilitySettings;
  tableId: string;
};

function toConfiguredEligibility(
  row: ConfiguredMemberEligibilityRow,
): ConfiguredMemberEligibilityResult | null {
  const tableId = configuredRowId(row);
  if (!tableId) return null;
  return {
    tableId,
    settings: memberEligibilityFromTableRow(row, DEFAULT_ELIGIBILITY_SETTINGS),
  };
}

/** GET /membership/v1/recurring/member-eligibility/configured */
export async function fetchConfiguredMemberEligibilityList(): Promise<ConfiguredMemberEligibilityResult | null> {
  const body = await callApi<ConfiguredListResponse<ConfiguredMemberEligibilityRow>>(
    `${CONFIGURED_PATH}?offset=0&limit=25`,
  );
  if (!body) {
    throw new RecurringApiError("The API could not find configured member eligibility (HTTP 404).");
  }
  for (const row of unwrapConfiguredRows(body.data)) {
    const mapped = toConfiguredEligibility(row);
    if (mapped) return mapped;
  }
  return null;
}

/** GET /membership/v1/recurring/member-eligibility/configured/{row_id} */
export async function fetchConfiguredMemberEligibilityById(
  rowId: string,
): Promise<ConfiguredMemberEligibilityResult | null> {
  const id = rowId.trim();
  if (!id) return null;
  const body = await callApi<ConfiguredRowResponse<ConfiguredMemberEligibilityRow>>(
    `${CONFIGURED_PATH}/${encodeURIComponent(id)}`,
  );
  if (!body?.data) return null;
  return toConfiguredEligibility(body.data);
}

export async function fetchConfiguredMemberEligibility(
  preferredRowId?: string,
): Promise<ConfiguredMemberEligibilityResult | null> {
  const preferred = preferredRowId?.trim();
  if (preferred) {
    const byId = await fetchConfiguredMemberEligibilityById(preferred);
    if (byId) return byId;
  }
  return fetchConfiguredMemberEligibilityList();
}

function approvalIdFromResponse(
  body: MemberEligibilityApprovalMutationResponse,
): string | undefined {
  const id = body.data?.id;
  return id != null && String(id) !== "" ? String(id) : undefined;
}

/** Submit a Member Eligibility insert for approval. */
export async function submitMemberEligibilityInsertApproval(
  settings: EligibilitySettings,
  note?: string,
): Promise<{ approvalId?: string }> {
  const payload: MemberEligibilityApprovalInsertPayload = {
    approval_type: "insert",
    module_name: MEMBER_ELIGIBILITY_MODULE_NAME,
    table_name: MEMBER_ELIGIBILITY_TABLE_NAME,
    data_key: MEMBER_ELIGIBILITY_DATA_KEY,
    new_data: toMemberEligibilityTableRow(settings),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<MemberEligibilityApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
  return { approvalId: approvalIdFromResponse(body) };
}

/** Submit a Member Eligibility update for approval. */
export async function submitMemberEligibilityUpdateApproval(
  previous: EligibilitySettings,
  next: EligibilitySettings,
  tableId: string,
  note?: string,
): Promise<{ approvalId?: string }> {
  const id = tableId.trim();
  if (!id) {
    throw new RecurringApiError(
      "Member Eligibility is missing its database id (table_id), so the update can’t be submitted.",
    );
  }

  const payload: MemberEligibilityApprovalUpdatePayload = {
    approval_type: "update",
    module_name: MEMBER_ELIGIBILITY_MODULE_NAME,
    table_name: MEMBER_ELIGIBILITY_TABLE_NAME,
    table_id: /^\d+$/.test(id) ? Number(id) : id,
    data_key: MEMBER_ELIGIBILITY_DATA_KEY,
    old_data: toMemberEligibilityTableRow(previous),
    new_data: toMemberEligibilityTableRow(next),
    ...(note?.trim() ? { note: note.trim() } : {}),
  };

  const body = await callApi<MemberEligibilityApprovalMutationResponse>(APPROVALS_PATH, {
    body: payload,
  });
  if (!body) {
    throw new RecurringApiError("The API could not find the approvals endpoint (HTTP 404).");
  }
  return { approvalId: approvalIdFromResponse(body) };
}

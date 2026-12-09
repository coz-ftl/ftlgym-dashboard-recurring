import type { EligibilitySettings } from "./rules";

/** Approvals API — Member Eligibility module constants. */
export const MEMBER_ELIGIBILITY_MODULE_NAME = "Member Eligibility";
export const MEMBER_ELIGIBILITY_TABLE_NAME = "param_recurring_member_eligibility";
/** Singleton business key for the member-eligibility row. */
export const MEMBER_ELIGIBILITY_DATA_KEY = "default";

/**
 * Member eligibility keys sent in approval new_data / old_data.
 * Matches editable toggles on the Member Eligibility page.
 */
export type MemberEligibilityTableRow = {
  new_registration: boolean;
  existing_registration: boolean;
  former_registration: boolean;
  duplicate_check: boolean;
  blacklist_check: boolean;
  id_verification: boolean;
};

export type MemberEligibilityApprovalInsertPayload = {
  approval_type: "insert";
  module_name: typeof MEMBER_ELIGIBILITY_MODULE_NAME;
  table_name: typeof MEMBER_ELIGIBILITY_TABLE_NAME;
  data_key: typeof MEMBER_ELIGIBILITY_DATA_KEY;
  new_data: MemberEligibilityTableRow;
  note?: string;
};

export type MemberEligibilityApprovalUpdatePayload = {
  approval_type: "update";
  module_name: typeof MEMBER_ELIGIBILITY_MODULE_NAME;
  table_name: typeof MEMBER_ELIGIBILITY_TABLE_NAME;
  table_id: string | number;
  data_key: typeof MEMBER_ELIGIBILITY_DATA_KEY;
  old_data: MemberEligibilityTableRow;
  new_data: MemberEligibilityTableRow;
  note?: string;
};

export type MemberEligibilityApprovalMutationResponse = {
  status: boolean;
  message: string;
  data?: { id?: number | string | null } | null;
};

/** UI settings → approval keys. */
export function toMemberEligibilityTableRow(
  settings: EligibilitySettings,
): MemberEligibilityTableRow {
  return {
    new_registration: settings.newRegistration,
    existing_registration: settings.existingRegistration,
    former_registration: settings.formerRegistration,
    duplicate_check: settings.duplicateCheck,
    blacklist_check: settings.blacklistCheck,
    id_verification: settings.idVerification,
  };
}

function asFlag(data: Record<string, unknown>, snake: string, camel: string, fallback: boolean): boolean {
  if (data[snake] !== undefined) return data[snake] !== false;
  if (data[camel] !== undefined) return data[camel] !== false;
  return fallback;
}

/** Configured / approval row → UI EligibilitySettings. */
export function memberEligibilityFromTableRow(
  data: Record<string, unknown>,
  fallback: EligibilitySettings,
): EligibilitySettings {
  return {
    newRegistration: asFlag(data, "new_registration", "newRegistration", fallback.newRegistration),
    existingRegistration: asFlag(
      data,
      "existing_registration",
      "existingRegistration",
      fallback.existingRegistration,
    ),
    formerRegistration: asFlag(
      data,
      "former_registration",
      "formerRegistration",
      fallback.formerRegistration,
    ),
    duplicateCheck: asFlag(data, "duplicate_check", "duplicateCheck", fallback.duplicateCheck),
    blacklistCheck: asFlag(data, "blacklist_check", "blacklistCheck", fallback.blacklistCheck),
    idVerification: asFlag(data, "id_verification", "idVerification", fallback.idVerification),
  };
}

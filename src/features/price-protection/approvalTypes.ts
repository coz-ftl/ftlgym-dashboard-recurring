import {
  PRICE_PROTECTION_DURATION_MONTHS,
  type PriceProtectionSettings,
} from "./rules";

/** Approvals API — Price Protection module constants. */
export const PRICE_PROTECTION_MODULE_NAME = "Price Protection";
export const PRICE_PROTECTION_TABLE_NAME = "param_recurring_price_protection";
/** Singleton business key for the price-protection row. */
export const PRICE_PROTECTION_DATA_KEY = "default";

/**
 * Price protection keys sent in approval new_data / old_data.
 * protection_duration is months as a number (e.g. 36), even while UI is non-editable.
 */
export type PriceProtectionTableRow = {
  protection_enabled: boolean;
  protection_duration: number;
  extension_requests: boolean;
  price_override_requests: boolean;
};

export type PriceProtectionApprovalInsertPayload = {
  approval_type: "insert";
  module_name: typeof PRICE_PROTECTION_MODULE_NAME;
  table_name: typeof PRICE_PROTECTION_TABLE_NAME;
  data_key: typeof PRICE_PROTECTION_DATA_KEY;
  new_data: PriceProtectionTableRow;
  note?: string;
};

export type PriceProtectionApprovalUpdatePayload = {
  approval_type: "update";
  module_name: typeof PRICE_PROTECTION_MODULE_NAME;
  table_name: typeof PRICE_PROTECTION_TABLE_NAME;
  table_id: string | number;
  data_key: typeof PRICE_PROTECTION_DATA_KEY;
  old_data: PriceProtectionTableRow;
  new_data: PriceProtectionTableRow;
  note?: string;
};

export type PriceProtectionApprovalMutationResponse = {
  status: boolean;
  message: string;
  data?: { id?: number | string | null } | null;
};

/** UI settings → approval keys (duration always numeric months). */
export function toPriceProtectionTableRow(
  settings: PriceProtectionSettings,
): PriceProtectionTableRow {
  return {
    protection_enabled: settings.protectionEnabled,
    protection_duration: PRICE_PROTECTION_DURATION_MONTHS,
    extension_requests: settings.extensionRequests,
    price_override_requests: settings.priceOverrideRequests,
  };
}

/** Configured / approval row → UI PriceProtectionSettings. */
export function priceProtectionFromTableRow(
  data: Record<string, unknown>,
  fallback: PriceProtectionSettings,
): PriceProtectionSettings {
  return {
    protectionEnabled:
      data.protection_enabled !== undefined
        ? data.protection_enabled !== false
        : data.protectionEnabled !== undefined
          ? data.protectionEnabled !== false
          : fallback.protectionEnabled,
    protectionDuration: PRICE_PROTECTION_DURATION_MONTHS,
    extensionRequests:
      data.extension_requests !== undefined
        ? data.extension_requests !== false
        : data.extensionRequests !== undefined
          ? data.extensionRequests !== false
          : fallback.extensionRequests,
    priceOverrideRequests:
      data.price_override_requests !== undefined
        ? data.price_override_requests !== false
        : data.priceOverrideRequests !== undefined
          ? data.priceOverrideRequests !== false
          : fallback.priceOverrideRequests,
  };
}

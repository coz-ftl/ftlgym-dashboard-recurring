import {
  CANCELLATION_ADMIN_FEE,
  CANCELLATION_CANCEL_BUTTON_AFTER,
  CANCELLATION_MINIMUM_COMMITMENT,
  type CancellationSettings,
} from "./rules";

/** Approvals API — Cancellation Rules module constants. */
export const CANCELLATION_RULES_MODULE_NAME = "Cancellation Rules";
export const CANCELLATION_RULES_TABLE_NAME = "param_recurring_cancel_rules";
/** Singleton business key for the cancellation-rules row. */
export const CANCELLATION_RULES_DATA_KEY = "default";

/**
 * Cancellation rules keys sent in approval new_data / old_data.
 * Fixed commitment/fee/button values are always included as numbers.
 */
export type CancellationRulesTableRow = {
  minimum_commitment: number;
  cancellation_admin_fee: number;
  cancel_button: number;
  show_payment_progress: boolean;
  confirmation_required: boolean;
};

export type CancellationRulesApprovalInsertPayload = {
  approval_type: "insert";
  module_name: typeof CANCELLATION_RULES_MODULE_NAME;
  table_name: typeof CANCELLATION_RULES_TABLE_NAME;
  data_key: typeof CANCELLATION_RULES_DATA_KEY;
  new_data: CancellationRulesTableRow;
  note?: string;
};

export type CancellationRulesApprovalUpdatePayload = {
  approval_type: "update";
  module_name: typeof CANCELLATION_RULES_MODULE_NAME;
  table_name: typeof CANCELLATION_RULES_TABLE_NAME;
  table_id: string | number;
  data_key: typeof CANCELLATION_RULES_DATA_KEY;
  old_data: CancellationRulesTableRow;
  new_data: CancellationRulesTableRow;
  note?: string;
};

export type CancellationRulesApprovalMutationResponse = {
  status: boolean;
  message: string;
  data?: { id?: number | string | null } | null;
};

/** UI settings → approval keys (fixed fields always numeric). */
export function toCancellationRulesTableRow(
  settings: CancellationSettings,
): CancellationRulesTableRow {
  return {
    minimum_commitment: CANCELLATION_MINIMUM_COMMITMENT,
    cancellation_admin_fee: CANCELLATION_ADMIN_FEE,
    cancel_button: CANCELLATION_CANCEL_BUTTON_AFTER,
    show_payment_progress: settings.showPaymentProgress,
    confirmation_required: settings.confirmationRequired,
  };
}

/** Configured / approval row → UI CancellationSettings (fixed numbers stay constants). */
export function cancellationRulesFromTableRow(
  data: Record<string, unknown>,
  fallback: CancellationSettings,
): CancellationSettings {
  return {
    showPaymentProgress:
      data.show_payment_progress !== undefined
        ? data.show_payment_progress !== false
        : data.showPaymentProgress !== undefined
          ? data.showPaymentProgress !== false
          : fallback.showPaymentProgress,
    confirmationRequired:
      data.confirmation_required !== undefined
        ? data.confirmation_required !== false
        : data.confirmationRequired !== undefined
          ? data.confirmationRequired !== false
          : fallback.confirmationRequired,
  };
}

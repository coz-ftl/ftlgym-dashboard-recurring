import type { RecoveryRules } from "./rules";

/** Approvals API — Recovery Rules module constants. */
export const RECOVERY_RULES_MODULE_NAME = "Recovery Rules";
export const RECOVERY_RULES_TABLE_NAME = "param_recurring_recovery_rules";
/** Singleton business key for the recovery-rules row. */
export const RECOVERY_RULES_DATA_KEY = "default";

/**
 * Recovery rules as stored in approval new_data / old_data (snake_case table columns).
 * Only fields used by the Recovery Rules UI.
 */
export type RecoveryRulesTableRow = {
  grace_enabled: boolean;
  grace_end_day: number;
  grace_access: boolean;
  auto_retry: boolean;
  retry_schedule: number[];
  retry_time: string;
};

export type RecoveryRulesApprovalInsertPayload = {
  approval_type: "insert";
  module_name: typeof RECOVERY_RULES_MODULE_NAME;
  table_name: typeof RECOVERY_RULES_TABLE_NAME;
  data_key: typeof RECOVERY_RULES_DATA_KEY;
  new_data: RecoveryRulesTableRow;
  note?: string;
};

export type RecoveryRulesApprovalUpdatePayload = {
  approval_type: "update";
  module_name: typeof RECOVERY_RULES_MODULE_NAME;
  table_name: typeof RECOVERY_RULES_TABLE_NAME;
  table_id: string | number;
  data_key: typeof RECOVERY_RULES_DATA_KEY;
  old_data: RecoveryRulesTableRow;
  new_data: RecoveryRulesTableRow;
  note?: string;
};

export type RecoveryRulesApprovalMutationResponse = {
  status: boolean;
  message: string;
};

/** UI rules → snake_case row for approval payloads. */
export function toRecoveryRulesTableRow(rules: RecoveryRules): RecoveryRulesTableRow {
  return {
    grace_enabled: rules.graceEnabled,
    grace_end_day: rules.graceEndDay,
    grace_access: rules.graceAccess,
    auto_retry: rules.autoRetry,
    retry_schedule: [...rules.retrySchedule],
    retry_time: rules.retryTime,
  };
}

/** Parse retry_schedule from API/DB (array, JSON string, or "25,1,10,20"). */
export function parseRetrySchedule(value: unknown, fallback: number[]): number[] {
  let raw: unknown = value;

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    try {
      raw = JSON.parse(trimmed);
    } catch {
      raw = trimmed.split(/[·,]/).map((part) => part.trim()).filter(Boolean);
    }
  }

  if (!Array.isArray(raw) || raw.length === 0) return fallback;
  const days = raw.map(Number).filter((n) => Number.isFinite(n) && n >= 1 && n <= 31);
  return days.length > 0 ? days : fallback;
}

/** Pending approval new_data → UI RecoveryRules (partial-safe). */
export function recoveryRulesFromTableRow(
  data: Record<string, unknown>,
  fallback: RecoveryRules,
): RecoveryRules {
  const schedule = data.retry_schedule ?? data.retrySchedule;
  return {
    graceEnabled:
      data.grace_enabled !== undefined
        ? data.grace_enabled !== false
        : data.graceEnabled !== undefined
          ? data.graceEnabled !== false
          : fallback.graceEnabled,
    graceEndDay: Number(data.grace_end_day ?? data.graceEndDay ?? fallback.graceEndDay) || fallback.graceEndDay,
    graceAccess:
      data.grace_access !== undefined
        ? data.grace_access !== false
        : data.graceAccess !== undefined
          ? data.graceAccess !== false
          : fallback.graceAccess,
    autoRetry:
      data.auto_retry !== undefined
        ? data.auto_retry !== false
        : data.autoRetry !== undefined
          ? data.autoRetry !== false
          : fallback.autoRetry,
    retrySchedule: parseRetrySchedule(schedule, fallback.retrySchedule),
    retryTime: String(data.retry_time ?? data.retryTime ?? fallback.retryTime),
  };
}

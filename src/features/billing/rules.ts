/**
 * Billing rules for Monthly AutoPay — the settings behind the Billing Rules page.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const BILLING_RULES_STORAGE_KEY = "ftl-autopay-billing-rules";
/** Configured row id in param_recurring_billing_rules (for update approvals). */
export const BILLING_RULES_TABLE_ID_KEY = "ftl-autopay-billing-rules-table-id";

/** Billing run day must stay inside this range (day of the month before). */
export const RUN_DAY_MIN = 15;
export const RUN_DAY_MAX = 28;

export type DailyRateBasis = "dim" | "d30";
export type Rounding = "r100" | "r1000" | "none";

export type BillingRules = {
  /**
   * Day of the month before the billing month when the first charge attempt runs.
   * Fixed for this release; kept so the billing simulation can still show the schedule.
   */
  runDay: number;

  /** Off = the first period is charged as a full month. */
  prorationEnabled: boolean;
  /** `dim` = monthly price ÷ days in that month; `d30` = monthly price ÷ 30. */
  dailyRateBasis: DailyRateBasis;
  rounding: Rounding;
};

export const DEFAULT_BILLING_RULES: BillingRules = {
  runDay: 25,
  prorationEnabled: true,
  dailyRateBasis: "dim",
  rounding: "r100",
};

export function clampRunDay(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BILLING_RULES.runDay;
  return Math.max(RUN_DAY_MIN, Math.min(RUN_DAY_MAX, Math.round(value)));
}

/** "25th" */
export function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export const ROUNDING_LABEL: Record<Rounding, string> = {
  r100: "Nearest Rp100",
  r1000: "Nearest Rp1.000",
  none: "No rounding",
};

export const DAILY_RATE_LABEL: Record<DailyRateBasis, string> = {
  dim: "Monthly price ÷ days in that month",
  d30: "Monthly price ÷ 30",
};

export function loadBillingRules(): BillingRules {
  if (typeof window === "undefined") return DEFAULT_BILLING_RULES;
  try {
    const raw = window.localStorage.getItem(BILLING_RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_BILLING_RULES;
    const parsed = JSON.parse(raw) as Partial<BillingRules>;
    const keys = Object.keys(DEFAULT_BILLING_RULES) as (keyof BillingRules)[];
    const rules = Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_BILLING_RULES[key]]),
    ) as BillingRules;
    return { ...rules, runDay: clampRunDay(Number(rules.runDay)) };
  } catch {
    return DEFAULT_BILLING_RULES;
  }
}

export function saveBillingRules(rules: BillingRules): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BILLING_RULES_STORAGE_KEY, JSON.stringify(rules));
}

export function loadBillingRulesTableId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BILLING_RULES_TABLE_ID_KEY);
    const id = (raw ?? "").trim();
    return id || null;
  } catch {
    return null;
  }
}

export function saveBillingRulesTableId(tableId: string): void {
  if (typeof window === "undefined") return;
  const id = tableId.trim();
  if (!id) return;
  window.localStorage.setItem(BILLING_RULES_TABLE_ID_KEY, id);
}

/**
 * Member eligibility settings — who can start Monthly AutoPay, by member type.
 * Local draft/saved values stay in localStorage; commits go through Approvals.
 */

export const ELIGIBILITY_STORAGE_KEY = "ftl-autopay-eligibility-settings";
/** Configured row id in param_recurring_member_eligibility (for update approvals). */
export const ELIGIBILITY_TABLE_ID_KEY = "ftl-autopay-eligibility-table-id";

export type EligibilitySettings = {
  /** New members: allow sign-ups through AutoPay. Goes to Approvals to change. */
  newRegistration: boolean;
  /** Existing active members: allow switching to AutoPay. Goes to Approvals to change. */
  existingRegistration: boolean;
  /** Former members: allow rejoining through AutoPay. Goes to Approvals to change. */
  formerRegistration: boolean;
  /** Match phone, email and KTP/passport so one person keeps one membership. */
  duplicateCheck: boolean;
  /** Block AutoPay sign-up for members on the blacklist. */
  blacklistCheck: boolean;
  /** KTP or passport photo required before the first payment. */
  idVerification: boolean;
};

export const DEFAULT_ELIGIBILITY_SETTINGS: EligibilitySettings = {
  newRegistration: true,
  existingRegistration: true,
  formerRegistration: true,
  duplicateCheck: true,
  blacklistCheck: true,
  idVerification: true,
};

export function loadEligibilitySettings(): EligibilitySettings {
  if (typeof window === "undefined") return DEFAULT_ELIGIBILITY_SETTINGS;
  try {
    const raw = window.localStorage.getItem(ELIGIBILITY_STORAGE_KEY);
    if (!raw) return DEFAULT_ELIGIBILITY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<EligibilitySettings>;
    const keys = Object.keys(DEFAULT_ELIGIBILITY_SETTINGS) as (keyof EligibilitySettings)[];
    return Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_ELIGIBILITY_SETTINGS[key]]),
    ) as EligibilitySettings;
  } catch {
    return DEFAULT_ELIGIBILITY_SETTINGS;
  }
}

export function saveEligibilitySettings(settings: EligibilitySettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ELIGIBILITY_STORAGE_KEY, JSON.stringify(settings));
}

export function loadEligibilityTableId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ELIGIBILITY_TABLE_ID_KEY);
    const id = raw?.trim();
    return id ? id : null;
  } catch {
    return null;
  }
}

export function saveEligibilityTableId(tableId: string): void {
  if (typeof window === "undefined") return;
  const id = tableId.trim();
  if (!id) return;
  window.localStorage.setItem(ELIGIBILITY_TABLE_ID_KEY, id);
}

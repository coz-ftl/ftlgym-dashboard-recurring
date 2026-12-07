/**
 * Member eligibility settings — who can start Monthly AutoPay, by member type.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const ELIGIBILITY_STORAGE_KEY = "ftl-autopay-eligibility-settings";

export type EligibilitySettings = {
  /** New members: allow sign-ups through AutoPay. Needs Management approval to change. */
  newRegistration: boolean;
  /** New members: block sign-up if the same KTP/passport has unpaid invoices on an old account. */
  newOutstandingBlock: boolean;
  /** Existing active members: allow switching to AutoPay. Needs Management approval to change. */
  existingRegistration: boolean;
  /** Existing active members: unpaid invoices must be settled before switching. */
  existingOutstandingBlock: boolean;
  /** Former members: allow rejoining through AutoPay. Needs Management approval to change. */
  formerRegistration: boolean;
  /** Former members: balance from the previous membership must be settled first. */
  formerOutstandingBlock: boolean;
  /** Match phone, email and KTP/passport so one person keeps one membership. */
  duplicateCheck: boolean;
  /** Block AutoPay sign-up for members on the blacklist. */
  blacklistCheck: boolean;
  /** KTP or passport photo required before the first payment. */
  idVerification: boolean;
};

export const DEFAULT_ELIGIBILITY_SETTINGS: EligibilitySettings = {
  newRegistration: true,
  newOutstandingBlock: true,
  existingRegistration: true,
  existingOutstandingBlock: true,
  formerRegistration: true,
  formerOutstandingBlock: true,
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

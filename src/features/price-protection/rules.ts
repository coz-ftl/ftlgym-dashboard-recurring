/**
 * Price protection settings — how long a member keeps their agreed monthly price and what ends it.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const PRICE_PROTECTION_STORAGE_KEY = "ftl-autopay-price-protection-settings";

export type PriceProtectionSettings = {
  /** AutoPay members keep their agreed monthly price. Needs Director approval to change. */
  protectionEnabled: boolean;
  /** Price stays protected during the grace period. */
  preserveDuringGrace: boolean;
  /** Management can request extra months for a member. Needs Director approval to change. */
  extensionRequests: boolean;
  /** Individual price changes for one member. Needs Director approval to change. */
  priceOverrideRequests: boolean;
};

export const DEFAULT_PRICE_PROTECTION_SETTINGS: PriceProtectionSettings = {
  protectionEnabled: true,
  preserveDuringGrace: true,
  extensionRequests: true,
  priceOverrideRequests: true,
};

export function loadPriceProtectionSettings(): PriceProtectionSettings {
  if (typeof window === "undefined") return DEFAULT_PRICE_PROTECTION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PRICE_PROTECTION_STORAGE_KEY);
    if (!raw) return DEFAULT_PRICE_PROTECTION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PriceProtectionSettings>;
    const keys = Object.keys(DEFAULT_PRICE_PROTECTION_SETTINGS) as (keyof PriceProtectionSettings)[];
    return Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_PRICE_PROTECTION_SETTINGS[key]]),
    ) as PriceProtectionSettings;
  } catch {
    return DEFAULT_PRICE_PROTECTION_SETTINGS;
  }
}

export function savePriceProtectionSettings(settings: PriceProtectionSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRICE_PROTECTION_STORAGE_KEY, JSON.stringify(settings));
}

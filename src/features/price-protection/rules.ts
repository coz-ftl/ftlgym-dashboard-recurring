/**
 * Price protection settings — how long a member keeps their agreed monthly price and what ends it.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const PRICE_PROTECTION_STORAGE_KEY = "ftl-autopay-price-protection-settings";
/** Configured row id in param_recurring_price_protection (for update approvals). */
export const PRICE_PROTECTION_TABLE_ID_KEY = "ftl-autopay-price-protection-table-id";

/** Fixed protection length in months (UI is non-editable for now). */
export const PRICE_PROTECTION_DURATION_MONTHS = 36;

export type PriceProtectionSettings = {
  /** AutoPay members keep their agreed monthly price. Goes to Approvals to change. */
  protectionEnabled: boolean;
  /** Duration in months (default 36; not editable in UI yet). */
  protectionDuration: number;
  /** Management can request extra months for a member. Goes to Approvals to change. */
  extensionRequests: boolean;
  /** Individual price changes for one member. Goes to Approvals to change. */
  priceOverrideRequests: boolean;
};

export const DEFAULT_PRICE_PROTECTION_SETTINGS: PriceProtectionSettings = {
  protectionEnabled: true,
  protectionDuration: PRICE_PROTECTION_DURATION_MONTHS,
  extensionRequests: true,
  priceOverrideRequests: true,
};

export function loadPriceProtectionSettings(): PriceProtectionSettings {
  if (typeof window === "undefined") return DEFAULT_PRICE_PROTECTION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PRICE_PROTECTION_STORAGE_KEY);
    if (!raw) return DEFAULT_PRICE_PROTECTION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PriceProtectionSettings>;
    return {
      protectionEnabled: parsed.protectionEnabled ?? DEFAULT_PRICE_PROTECTION_SETTINGS.protectionEnabled,
      protectionDuration: PRICE_PROTECTION_DURATION_MONTHS,
      extensionRequests: parsed.extensionRequests ?? DEFAULT_PRICE_PROTECTION_SETTINGS.extensionRequests,
      priceOverrideRequests:
        parsed.priceOverrideRequests ?? DEFAULT_PRICE_PROTECTION_SETTINGS.priceOverrideRequests,
    };
  } catch {
    return DEFAULT_PRICE_PROTECTION_SETTINGS;
  }
}

export function savePriceProtectionSettings(settings: PriceProtectionSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    PRICE_PROTECTION_STORAGE_KEY,
    JSON.stringify({
      ...settings,
      protectionDuration: PRICE_PROTECTION_DURATION_MONTHS,
    }),
  );
}

export function loadPriceProtectionTableId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PRICE_PROTECTION_TABLE_ID_KEY);
    const id = (raw ?? "").trim();
    return id || null;
  } catch {
    return null;
  }
}

export function savePriceProtectionTableId(tableId: string): void {
  if (typeof window === "undefined") return;
  const id = tableId.trim();
  if (!id) return;
  window.localStorage.setItem(PRICE_PROTECTION_TABLE_ID_KEY, id);
}

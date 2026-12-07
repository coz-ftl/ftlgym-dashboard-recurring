/**
 * Cancellation rules — the minimum commitment, when members can cancel in the app, and what happens after.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const CANCELLATION_STORAGE_KEY = "ftl-autopay-cancellation-settings";

export type CancellationSettings = {
  /** Show "1 of 4" and the date cancellation opens in the app. */
  showPaymentProgress: boolean;
  /** One warning screen before AutoPay is cancelled. */
  confirmationRequired: boolean;
  /** Offer something to keep the member, shown only after they confirm. */
  retentionOffer: boolean;
  /** Ask why the member is cancelling. One tap, skippable. */
  askReason: boolean;
};

export const DEFAULT_CANCELLATION_SETTINGS: CancellationSettings = {
  showPaymentProgress: true,
  confirmationRequired: true,
  retentionOffer: false,
  askReason: true,
};

export function loadCancellationSettings(): CancellationSettings {
  if (typeof window === "undefined") return DEFAULT_CANCELLATION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(CANCELLATION_STORAGE_KEY);
    if (!raw) return DEFAULT_CANCELLATION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CancellationSettings>;
    const keys = Object.keys(DEFAULT_CANCELLATION_SETTINGS) as (keyof CancellationSettings)[];
    return Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_CANCELLATION_SETTINGS[key]]),
    ) as CancellationSettings;
  } catch {
    return DEFAULT_CANCELLATION_SETTINGS;
  }
}

export function saveCancellationSettings(settings: CancellationSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CANCELLATION_STORAGE_KEY, JSON.stringify(settings));
}

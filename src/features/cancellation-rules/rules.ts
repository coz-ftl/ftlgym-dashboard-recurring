/**
 * Cancellation rules — the minimum commitment, when members can cancel in the app, and what happens after.
 * Local draft/saved values stay in localStorage; commits go through Approvals.
 */

export const CANCELLATION_STORAGE_KEY = "ftl-autopay-cancellation-settings";
/** Configured row id in param_recurring_cancel_rules (for update approvals). */
export const CANCELLATION_TABLE_ID_KEY = "ftl-autopay-cancellation-table-id";

/** Fixed minimum commitment in monthly payments (UI is non-editable for now). */
export const CANCELLATION_MINIMUM_COMMITMENT = 4;
/** Fixed cancellation admin fee in Rupiah (UI is non-editable for now). */
export const CANCELLATION_ADMIN_FEE = 600_000;
/** Cancel button enabled after this many months / payments (UI is non-editable for now). */
export const CANCELLATION_CANCEL_BUTTON_AFTER = 4;

export type CancellationSettings = {
  /** Show "1 of 4" and the date cancellation opens in the app. */
  showPaymentProgress: boolean;
  /** One warning screen before AutoPay is cancelled. */
  confirmationRequired: boolean;
};

export const DEFAULT_CANCELLATION_SETTINGS: CancellationSettings = {
  showPaymentProgress: true,
  confirmationRequired: true,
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

export function loadCancellationTableId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CANCELLATION_TABLE_ID_KEY);
    const id = raw?.trim();
    return id ? id : null;
  } catch {
    return null;
  }
}

export function saveCancellationTableId(tableId: string): void {
  if (typeof window === "undefined") return;
  const id = tableId.trim();
  if (!id) return;
  window.localStorage.setItem(CANCELLATION_TABLE_ID_KEY, id);
}

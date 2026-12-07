/**
 * Payment method settings — which cards members can use and how card data is verified.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const PAYMENT_METHOD_STORAGE_KEY = "ftl-autopay-payment-method-settings";

export type CardNetwork = "visa" | "mastercard" | "jcb";

export type PaymentMethodSettings = {
  /** Networks members can add in the Stride App. Changing these needs Management approval. */
  cardNetworks: Record<CardNetwork, boolean>;
  creditCards: boolean;
  debitCards: boolean;
  /** Rp0 authorization when a card is added. */
  cardVerification: boolean;
  /** Members can save more than one card. */
  multipleCards: boolean;
  /** Charged only after the primary card fails a retry. */
  backupCard: boolean;
};

export const DEFAULT_PAYMENT_METHOD_SETTINGS: PaymentMethodSettings = {
  cardNetworks: { visa: true, mastercard: true, jcb: true },
  creditCards: true,
  debitCards: true,
  cardVerification: true,
  multipleCards: true,
  backupCard: false,
};

export function loadPaymentMethodSettings(): PaymentMethodSettings {
  if (typeof window === "undefined") return DEFAULT_PAYMENT_METHOD_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PAYMENT_METHOD_STORAGE_KEY);
    if (!raw) return DEFAULT_PAYMENT_METHOD_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PaymentMethodSettings>;
    const keys = Object.keys(DEFAULT_PAYMENT_METHOD_SETTINGS) as (keyof PaymentMethodSettings)[];
    const picked = Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_PAYMENT_METHOD_SETTINGS[key]]),
    ) as PaymentMethodSettings;
    return {
      ...picked,
      cardNetworks: { ...DEFAULT_PAYMENT_METHOD_SETTINGS.cardNetworks, ...parsed.cardNetworks },
    };
  } catch {
    return DEFAULT_PAYMENT_METHOD_SETTINGS;
  }
}

export function savePaymentMethodSettings(settings: PaymentMethodSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PAYMENT_METHOD_STORAGE_KEY, JSON.stringify(settings));
}

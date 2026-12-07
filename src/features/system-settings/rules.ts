/**
 * System settings — webhook, retry queue and membership sync switches.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const SYSTEM_SETTINGS_STORAGE_KEY = "ftl-autopay-system-settings";

export type SystemSettings = {
  /** Retry failed webhook deliveries, up to 5 times with backoff. */
  webhookRetry: boolean;
  /** Email and Slack alert to the on-call admin when delivery drops below 98%. */
  webhookDeliveryAlert: boolean;
  /** Pause the retry queue while the gateway is down. Grace deadlines extend by the outage length. */
  queueAutoPause: boolean;
  /** Members can enter with the payment receipt QR while sync is pending. Needs Management approval to change. */
  receiptAccess: boolean;
};

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  webhookRetry: true,
  webhookDeliveryAlert: true,
  queueAutoPause: true,
  receiptAccess: true,
};

export function loadSystemSettings(): SystemSettings {
  if (typeof window === "undefined") return DEFAULT_SYSTEM_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SYSTEM_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SYSTEM_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SystemSettings>;
    const keys = Object.keys(DEFAULT_SYSTEM_SETTINGS) as (keyof SystemSettings)[];
    return Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_SYSTEM_SETTINGS[key]]),
    ) as SystemSettings;
  } catch {
    return DEFAULT_SYSTEM_SETTINGS;
  }
}

export function saveSystemSettings(settings: SystemSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SYSTEM_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

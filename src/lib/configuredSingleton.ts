/**
 * Shared helpers for singleton “configured” rule APIs
 * (recovery / billing / price-protection / member-eligibility / cancel-rules).
 */

export type ConfiguredListMeta = {
  total?: number | null;
  total_record?: number | null;
  page?: number | null;
  per_page?: number | null;
  offset?: number | null;
  limit?: number | null;
};

export type ConfiguredListResponse<T> = {
  status: boolean;
  message: string;
  data: T[] | T | null;
  error_code?: string | null;
  meta?: ConfiguredListMeta | null;
  timestamp?: string | null;
};

export type ConfiguredRowResponse<T> = {
  status: boolean;
  message: string;
  data: T | null;
  error_code?: string | null;
  timestamp?: string | null;
};

/** Normalize list `data` that may be an array, a single object, or null. */
export function unwrapConfiguredRows<T>(data: T[] | T | null | undefined): T[] {
  if (data == null) return [];
  return Array.isArray(data) ? data : [data];
}

/** Primary key from a configured row (`id`). */
export function configuredRowId(row: { id?: unknown } | null | undefined): string | undefined {
  if (!row || row.id == null) return undefined;
  const id = String(row.id).trim();
  return id || undefined;
}

export function asBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === 0 || value === "0" || value === "false") return false;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value == null) return fallback;
  return Boolean(value);
}

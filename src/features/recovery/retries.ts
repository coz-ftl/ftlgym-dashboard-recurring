// Retry attempts of one billing cycle (shown in the popup on the Payment Recovery page).
// API: GET /membership/v1/recurring/cycles/{cycle_id}/retries — mapped to `RetryAttempt` in ./retriesApi.ts.
// This file is safe to import from client components.

import type { PillTone } from "@/components/ui/StatusPill";

/** One retry attempt, ready to show. */
export type RetryAttempt = {
  id: string;
  /** 1 for the first retry, 2 for the second, and so on. */
  attempt: number;
  /** Gateway reference of the attempt (API `reff_id`). */
  reference: string;
  /** When the retry ran, as sent by the API: "2026-11-06 16:42:41". */
  dateRetry: string;
  /** Raw status code from the API. */
  status: number | null;
  note: string;
};

/** What the popup gets back. Errors are returned (not thrown) so their text survives a production build. */
export type RetriesResult =
  | { ok: true; attempts: RetryAttempt[] }
  | { ok: false; message: string; hint?: string };

// ----- What the API sends -----

export type RetryApiItem = {
  id: string | number;
  transaksi_id?: string | number | null;
  attempt: number;
  reff_id?: string | null;
  date_retry?: string | null;
  created_at?: string | null;
  status?: number | null;
  note?: string | null;
};

export type RetriesListResponse = {
  status: boolean;
  message: string;
  data: RetryApiItem[];
};

/**
 * Text and color for the API status code.
 * ASSUMPTION: 0 = failed, 1 = succeeded (every attempt in the sample is 0 for a case with all
 * retries used). Confirm with the backend; change the codes here if they differ.
 */
export function retryStatus(attempt: Pick<RetryAttempt, "status" | "dateRetry" | "reference">): {
  label: string;
  tone: PillTone;
} {
  // A slot with no date, reference or status has not run yet (e.g. 0 of 4 used).
  if (!attempt.dateRetry && !attempt.reference && attempt.status === null) {
    return { label: "Not tried", tone: "neutral" };
  }
  if (attempt.status === 0) return { label: "Failed", tone: "danger" };
  if (attempt.status === 1) return { label: "Success", tone: "success" };
  return { label: attempt.status === null ? "Unknown" : `Status ${attempt.status}`, tone: "neutral" };
}

"use server";

import { RecurringApiError } from "@/lib/recurringApi";
import type { RetriesResult } from "./retries";
import { fetchRetries } from "./retriesApi";

/**
 * Called by the Retries popup. Runs on the server so the API token stays private.
 * Returns the error instead of throwing, so the popup can show the real message.
 */
export async function loadRetries(cycleId: string): Promise<RetriesResult> {
  try {
    return { ok: true, attempts: await fetchRetries(cycleId) };
  } catch (error) {
    if (error instanceof RecurringApiError) return { ok: false, message: error.message, hint: error.hint };
    return { ok: false, message: "Something went wrong while loading the retries." };
  }
}

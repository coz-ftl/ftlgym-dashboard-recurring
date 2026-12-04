import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { RetriesListResponse, RetryApiItem, RetryAttempt } from "./retries";

function toAttempt(item: RetryApiItem): RetryAttempt {
  return {
    id: String(item.id),
    attempt: item.attempt,
    reference: item.reff_id?.trim() ?? "",
    dateRetry: (item.date_retry ?? item.created_at ?? "").trim(),
    status: item.status ?? null,
    note: item.note?.trim() ?? "",
  };
}

/** Load every retry attempt of one billing cycle, first attempt first. */
export async function fetchRetries(cycleId: string): Promise<RetryAttempt[]> {
  // The id goes into the URL path, so only plain digits are allowed.
  if (!/^\d+$/.test(cycleId)) throw new RecurringApiError("This case has no valid billing cycle id.");

  const body = await callApi<RetriesListResponse>(`/membership/v1/recurring/cycles/${cycleId}/retries`);
  if (!body) throw new RecurringApiError("The API could not find retries for this cycle (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
  }
  return body.data.map(toAttempt).sort((a, b) => a.attempt - b.attempt);
}

import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { RecoveryApiItem, RecoveryCase, RecoveryListResponse, RecoveryStage } from "./types";

// One request returns every recovery case (limit=-1), so the page does not loop through the list.
const LIST_PATH = "/membership/v1/recurring/recovery?offset=0&limit=-1";

/** Map API status text onto the stage tabs we already have. */
export function stageFromStatus(status: string): RecoveryStage {
  const s = status.trim().toLowerCase();
  if (s.includes("grace")) return "grace";
  if (s.includes("disput")) return "disputed";
  if (s.includes("recover")) return "recovered";
  // "Suspended", "Retries Exhausted", and anything else open stays in Suspended.
  return "suspended";
}

function toRow(item: RecoveryApiItem): RecoveryCase {
  const subscriptionId = String(item.subscription_id);
  const cycleId = item.cycle_id == null ? "" : String(item.cycle_id);
  const statusLabel = item.status?.trim() || "Unknown";
  const stage = stageFromStatus(statusLabel);

  return {
    id: cycleId ? `${subscriptionId}-${cycleId}` : subscriptionId,
    subscriptionId,
    memberName: item.member?.trim() ?? "",
    club: item.club?.trim() ?? "",
    reason: item.failure_reason?.trim() ?? "",
    memberSubtitle: item.member_subtitle?.trim() ?? "",
    amountDue: item.amount_due ?? 0,
    amountDueLabel: item.amount_due_label?.trim() ?? "",
    failedAt: item.failure_date ? item.failure_date.slice(0, 10) : "",
    failedAtLabel: item.failure_date_label?.trim() ?? "",
    graceEndsAt: item.grace_deadline ? item.grace_deadline.slice(0, 10) : null,
    graceDeadlineLabel: item.grace_deadline_label?.trim() ?? "",
    deadlineNote: stage === "disputed" ? item.grace_deadline_label?.trim() ?? "" : "",
    retriesUsed: item.retries_used ?? 0,
    retriesTotal: item.retries_max ?? 0,
    retriesLabel: item.retries_label?.trim() ?? "",
    statusLabel,
    stage,
    actions: {
      view: item.actions?.view ?? true,
      retry: item.actions?.retry ?? false,
      remind: item.actions?.remind ?? false,
    },
  };
}

/**
 * Load every recovery case in a single API call.
 */
export async function fetchRecoveryCases(): Promise<RecoveryCase[]> {
  const body = await callApi<RecoveryListResponse>(LIST_PATH);
  if (!body) throw new RecurringApiError("The API could not find the recovery list (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
  }
  return body.data.map(toRow);
}

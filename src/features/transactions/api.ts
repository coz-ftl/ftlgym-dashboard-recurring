import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { PaymentApi, PaymentsResponse, Transaction } from "./types";

// One request returns every payment (limit=-1), so the page does not loop through the list.
const LIST_PATH = "/membership/v1/recurring/payments?offset=0&limit=-1";

function toRow(payment: PaymentApi): Transaction {
  // console.log("toRow", payment);
  return {
    id: String(payment.transaction_id),
    subscriptionId: String(payment.subscription_id),
    memberName: payment.member?.trim() ?? "",
    userName: payment.user_name?.trim() ?? "",
    gymmasterId: payment.member_id_gymmaster == null ? "" : String(payment.member_id_gymmaster),
    club: payment.club ?? "",
    packageTitle: payment.package ?? "",
    amount: payment.amount ?? 0,
    paidAt: payment.payment_date ?? "",
    // Prefer the human-readable label when the API sends one; otherwise the raw method.
    method: (payment.method_label ?? payment.method)?.trim() ?? "",
    status: payment.status?.trim() || "Unknown",
    gatewayRef: payment.gateway_ref?.trim() ?? "",
    reconciliation: payment.reconciliation?.trim() ?? "",
    attempt: payment.attempt ?? 1,
    cycleDate: payment.cycle_date ? payment.cycle_date.slice(0, 10) : "",
    failureReason: payment.failure_reason?.trim() ?? "",
  };
}

/**
 * Load every payment in a single API call, newest first.
 */
export async function fetchTransactions(): Promise<Transaction[]> {
  const body = await callApi<PaymentsResponse>(LIST_PATH);
  if (!body) throw new RecurringApiError("The API could not find the payment list (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
  }

  return body.data
    .map(toRow)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt) || b.id.localeCompare(a.id));
}

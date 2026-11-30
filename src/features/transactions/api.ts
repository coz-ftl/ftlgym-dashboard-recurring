import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { PaymentApi, PaymentsResponse, Transaction } from "./types";

// The payments endpoint does not accept limit=-1 (HTTP 400). Some later pages also fail
// with a backend parse error on a bad record; when that happens we keep what we already have.
const LIST_PATH = "/membership/v1/recurring/payments";
/** Try the larger size first; fall back if the API rejects it. */
const PREFERRED_PAGE_SIZE = 50;
const FALLBACK_PAGE_SIZE = 5;

function toRow(payment: PaymentApi): Transaction {
  return {
    id: String(payment.transaction_id),
    subscriptionId: String(payment.subscription_id),
    memberName: payment.member?.trim() ?? "",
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

/** One page of payments from the API. */
async function fetchPage(offset: number, limit: number): Promise<PaymentsResponse> {
  const body = await callApi<PaymentsResponse>(`${LIST_PATH}?offset=${offset}&limit=${limit}`);
  if (!body) throw new RecurringApiError("The API could not find the payment list (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
  }
  return body;
}

/** True when the API rejected the page size (or hit a bad record) with HTTP 400. */
function isBadRequest(error: unknown): boolean {
  return error instanceof RecurringApiError && /HTTP 400/.test(error.message);
}

/**
 * Load every payment the API will give us, newest first.
 * Pages through the list. If a later page fails, returns what was already loaded.
 */
export async function fetchTransactions(): Promise<Transaction[]> {
  let pageSize = PREFERRED_PAGE_SIZE;
  let first: PaymentsResponse;

  try {
    first = await fetchPage(0, pageSize);
  } catch (error) {
    if (!isBadRequest(error)) throw error;
    pageSize = FALLBACK_PAGE_SIZE;
    first = await fetchPage(0, pageSize);
  }

  const payments: PaymentApi[] = [...first.data];
  const total = first.meta?.total ?? payments.length;

  while (payments.length < total) {
    try {
      const page = await fetchPage(payments.length, pageSize);
      if (page.data.length === 0) break;
      payments.push(...page.data);
    } catch (error) {
      // A later page can fail on a bad backend record; keep what we already have.
      if (isBadRequest(error) && payments.length > 0) break;
      throw error;
    }
  }

  return payments
    .map(toRow)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt) || b.id.localeCompare(a.id));
}

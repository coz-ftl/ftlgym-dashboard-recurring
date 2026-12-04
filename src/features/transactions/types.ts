import type { DateRange } from "@/features/dashboard/types";

// ----- What the API sends -----

/** One record of GET /membership/v1/recurring/payments (only the fields this page reads). */
export type PaymentApi = {
  transaction_id: string;
  subscription_id: string;
  cycle_id: number | null;
  cycle_date: string | null; // "2026-11-10"
  attempt: number; // which payment attempt of the cycle: 1, 2, ...
  member: string;
  member_id_gymmaster: number | string | null;
  user_name: string;
  club_id: number | null;
  club: string;
  package: string;
  amount: number; // Rupiah
  payment_date: string; // "2026-11-24 18:25:46"
  method: string | null;
  method_label: string | null;
  status: string; // "Paid", ...
  failure_reason: string | null;
  gateway_ref: string | null;
  reconciliation: string | null; // "Matched", ...
};

export type PaymentsResponse = {
  status: boolean;
  message: string;
  data: PaymentApi[];
  meta?: {
    total?: number | null;
    offset?: number | null;
    limit?: number | null;
  } | null;
};

// ----- What the page uses -----

/** One payment attempt (a single row of the table). */
export type Transaction = {
  id: string;
  subscriptionId: string;
  memberName: string;
  userName: string;
  gymmasterId: string;
  club: string;
  packageTitle: string;
  /** Rupiah. */
  amount: number;
  /** "2026-11-24 18:25:46" */
  paidAt: string;
  /** Payment method text, e.g. "Visa •••• 2208". Empty when the API does not say. */
  method: string;
  /** Status text from the API, e.g. "Paid". */
  status: string;
  gatewayRef: string;
  /** Whether the payment matches the bank's settlement file, e.g. "Matched". Empty when unknown. */
  reconciliation: string;
  /** Payment attempt number within its billing cycle. */
  attempt: number;
  /** The billing cycle this payment belongs to (YYYY-MM-DD). */
  cycleDate: string;
  /** Why the payment failed. Empty when it did not fail. */
  failureReason: string;
};

// ----- Filters -----

export type TransactionFilters = {
  search: string;
  /** Same date range as the dashboard: first and last day, picked as whole months. */
  range: DateRange;
  club: string; // "all" or a club name
  status: string; // "all" or a status text from the data
};

export type TransactionSummary = {
  /** Total of the Paid transactions, in Rupiah. */
  collected: number;
  /** Number of transactions per status, the most common first. */
  counts: [status: string, count: number][];
  /** Transactions that go through reconciliation (the ones that have a reconciliation status). */
  reconcilable: number;
  /** Transactions still waiting for the bank's settlement file. */
  pendingSettlement: number;
  /** Transactions whose settlement does not match the bank's file. */
  unmatched: number;
};

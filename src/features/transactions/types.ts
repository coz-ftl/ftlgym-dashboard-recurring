// Shapes used by the Transactions page. When the real API is ready, map its response to `Transaction`
// (see ./api.ts) and nothing else on the page has to change.

/** Outcome of one payment attempt. */
export type PaymentStatus = "Paid" | "Failed" | "Processing" | "Refunded" | "Disputed";

/** Whether the payment was matched against the bank's settlement file. */
export type ReconciliationStatus = "Matched" | "Pending" | "Unmatched" | "Not applicable";

export type CardBrand = "Visa" | "Mastercard" | "JCB";

export type EventTone = "success" | "danger" | "warning" | "info";

/** One line of the "Gateway & system events" list. */
export type TransactionEvent = {
  title: string;
  /** "2027-05-25 02:07:14", or null when there is no time yet. */
  at: string | null;
  tone: EventTone;
};

/** One payment attempt, retry or refund (a single row of the table). */
export type Transaction = {
  id: string;
  subscriptionId: string;
  memberName: string;
  club: string;
  /** Rupiah. */
  amount: number;
  /** "2027-05-25 02:07:14" (Jakarta time). */
  paidAt: string;
  cardBrand: CardBrand;
  cardLast4: string;
  status: PaymentStatus;
  gatewayRef: string;
  reconciliation: ReconciliationStatus;
  /** What kind of attempt this is, e.g. "AutoPay charge", "Automatic retry 2 of 5", "Refund". */
  kind: string;
  /** What the payment covers, e.g. "June 2027". */
  period: string;
  events: TransactionEvent[];
  /** Extra explanation shown in an amber box. Empty when there is nothing to add. */
  note: string;
};

// ----- Filters -----

export type RangeFilter = "7d" | "30d" | "90d" | "all";

export type TransactionFilters = {
  search: string;
  range: RangeFilter;
  club: string; // "all" or a club name
  status: "all" | PaymentStatus;
  method: "all" | CardBrand;
};

export type TransactionSummary = {
  /** Total of the Paid transactions, in Rupiah. */
  collected: number;
  counts: Record<PaymentStatus, number>;
  /** Transactions that go through reconciliation (everything except failed attempts). */
  reconcilable: number;
  /** Transactions still waiting for the bank's settlement file. */
  pendingSettlement: number;
  /** Transactions whose settlement does not match the bank's file. */
  unmatched: number;
};

// Shapes of the dummy data. In a real app these would match your API / database rows.

export type Region = "Jakarta" | "Bali";
export type MembershipType = "All Access" | "Single Club" | "Regional";

/** Subscription status. A member in "Grace Period" is still subscribed while the payment is recovered. */
export type SubscriptionStatus = "Active" | "Grace Period" | "Suspended" | "AutoPay Off";

/**
 * One AutoPay subscription (one member).
 * All dates are ISO strings (YYYY-MM-DD) so they compare correctly as plain text.
 */
export type Subscription = {
  id: string;
  memberName: string;
  club: string;
  region: Region;
  membershipType: MembershipType;
  plan: "Blue Monthly" | "Ultra Monthly";
  monthlyPrice: number; // Rupiah
  status: SubscriptionStatus;
  startedAt: string;
  graceEndsAt?: string; // only for "Grace Period"
  suspendedAt?: string; // only for "Suspended"
  cancelledAt?: string; // only for "AutoPay Off"
};

/**
 * Outcome of one monthly charge:
 * - Paid:      succeeded on the first attempt
 * - Recovered: first attempt failed, a retry succeeded
 * - Failed:    still unpaid
 */
export type ChargeStatus = "Paid" | "Recovered" | "Failed";

/** One monthly charge for one subscription. Each month is charged from the 25th and is due on the 1st. */
export type Charge = {
  id: string;
  subscriptionId: string;
  amount: number; // Rupiah
  dueDate: string;
  status: ChargeStatus;
};

// ----- Filters -----

export type RangeId = "current-month" | "last-3-months" | "last-6-months" | "year-to-date";
/** "all" or a club_id as text, e.g. "86". */
export type ClubFilter = string;
export type MembershipTypeFilter = "all" | MembershipType;

export type DashboardFilters = {
  range: RangeId;
  club: ClubFilter;
  membershipType: MembershipTypeFilter;
};

export type DateRange = { from: string; to: string };

/**
 * Filters of the live dashboard (KPI cards and charts). The API groups figures by month, so the
 * range always starts on the 1st of a month and ends on the last day of a month (YYYY-MM-DD).
 */
export type LiveFilters = {
  range: DateRange;
  club: ClubFilter;
};

// ----- Cards -----

export type KpiTone = "success" | "danger" | "warning" | "neutral";

export type KpiCardData = {
  id: string;
  label: string;
  value: string;
  /** Optional small text under the value. Cards without it show only the label and value. */
  note?: string;
  tone: KpiTone;
};

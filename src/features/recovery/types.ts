// Shapes used by the Payment Recovery page.
// API: GET /membership/v1/recurring/recovery — mapped to `RecoveryCase` in ./api.ts.

/** Which stage of the recovery process a case is in (used for tabs / filters). */
export type RecoveryStage = "grace" | "suspended";

/** Action buttons the API allows for one case. */
export type RecoveryActions = {
  view: boolean;
  retry: boolean;
  remind: boolean;
};

/** One failed payment that needs (or needed) recovery. */
export type RecoveryCase = {
  id: string;
  cycle_id: string;
  subscriptionId: string;
  memberName: string;
  /** The member's GymMaster id (API `member_id_gymmaster`), used to send a payment link. "" when missing. */
  gymmasterId: string;
  club: string;
  /** Why the payment failed, or member_subtitle without the club when the API sends one. */
  reason: string;
  /** Prefixed subtitle under the member name (API `member_subtitle`). */
  memberSubtitle: string;
  /** Rupiah still owed. 0 when the case was recovered. */
  amountDue: number;
  /** Display amount from the API when provided. */
  amountDueLabel: string;
  /** When the charge first failed (YYYY-MM-DD). */
  failedAt: string;
  /** Short failure date from the API, e.g. "10 Oct". */
  failedAtLabel: string;
  /**
   * Grace deadline (YYYY-MM-DD), or null when there is none
   * (suspended past grace, disputed case date, recovered).
   */
  graceEndsAt: string | null;
  /** API deadline text, e.g. "8 Dec · 7 days" or "23 Oct · 39 days overdue". */
  graceDeadlineLabel: string;
  grace_days_left: number;
  /** Extra deadline text for disputed cases. Empty otherwise. */
  deadlineNote: string;
  /** Retries used so far. */
  retriesUsed: number;
  /** Total retry slots from the API. */
  retriesTotal: number;
  /** Prefixed retries text from the API, e.g. "4 of 4". */
  retriesLabel: string;
  /** Status string from the API, shown on the pill. */
  statusLabel: string;
  stage: RecoveryStage;
  actions: RecoveryActions;
};

export type StageFilter = "all" | RecoveryStage;

export type StageTab = {
  id: StageFilter;
  label: string;
  count: number;
  /** Tailwind text color for the big number. */
  toneClass: string;
};

// ----- What the API sends -----

export type RecoveryApiItem = {
  subscription_id: string | number;
  plan_id?: number | null;
  cycle_id?: string | null;
  member: string;
  member_id?: number | null;
  member_id_gymmaster?: number | null;
  club_id?: number | null;
  club: string;
  package?: string | null;
  category?: string | null;
  amount_due: number;
  amount_due_label?: string | null;
  failure_reason?: string | null;
  member_subtitle?: string | null;
  failure_date: string;
  failure_date_label?: string | null;
  grace_deadline?: string | null;
  grace_deadline_label?: string | null;
  grace_days_left?: number | null;
  retries_used: number;
  retries_max: number;
  retries_label?: string | null;
  next_attempt?: number | null;
  status: string;
  phone_member?: string | null;
  actions?: {
    view?: boolean;
    retry?: boolean;
    remind?: boolean;
  } | null;
};

export type RecoveryListResponse = {
  status: boolean;
  message: string;
  data: RecoveryApiItem[];
  meta?: {
    total?: number | null;
    offset?: number | null;
    limit?: number | null;
  } | null;
};

// ----- What the API sends -----

/** The fields both recurring endpoints send for one plan (snake_case, as the API names them). */
export type RecurringRecordBase = {
  id: number;
  member_id: number;
  member_name: string;
  member_id_gymmaster: number | string | null;
  phone_member: string | null;
  club_id: number;
  club_name: string;
  package_id: number;
  package_title: string;
  package_price: number;
  category_title: string;
  start_date: string; // "2026-11-25 00:00:00"
  next_cycle: string | null; // "2027-01-10"
  cycle_id: number | null; // the current billing cycle
  status: number;
  status_label: string; // "Active", "Stopped", "Hold", ...
  membership_used: string; // "1/12"
  all_cycles_used: boolean;
  note: string | null;
  created_at: string; // "2026-11-25 18:25:22"
  created_by_name: string | null;
};

/** One record of GET /membership/v1/recurring (the list). */
export type RecurringPlanApi = RecurringRecordBase & {
  used_retries: number;
};

/** One retry attempt inside a billing cycle. */
export type RecurringRetryApi = {
  attempt: number; // 1 … 4
  date: string | null; // "2026-11-18 17:15:07"
  status: string; // "Pending", "Unused", ...
  status_code: number | null;
  note: string | null;
};

/** One billing cycle inside a detail record. */
export type RecurringCycleApi = {
  id: number;
  cycle_date: string; // "2026-10-25"
  status: number;
  status_label: string; // "Paid", "Unpaid", "Blocked"
  note: string | null;
  retry_count: number; // retries used in this cycle
  retry_label: string; // "4/4"
  retries: RecurringRetryApi[];
};

/** One record of GET /membership/v1/recurring/{id}: the list fields plus every billing cycle. */
export type RecurringDetailApi = RecurringRecordBase & {
  created_by: number | null;
  cycles: RecurringCycleApi[];
};

export type RecurringListResponse = {
  status: boolean;
  message: string;
  data: RecurringPlanApi[];
};

export type RecurringDetailResponse = {
  status: boolean;
  message: string;
  data: RecurringDetailApi | null;
};

// ----- What the table uses -----

/** One table row (camelCase, dates as plain YYYY-MM-DD). */
export type SubscriptionRow = {
  id: string;
  memberId: string;
  memberName: string;
  phone: string;
  clubName: string;
  packageTitle: string;
  categoryTitle: string;
  monthlyPrice: number;
  startDate: string;
  /** Date of the next charge (YYYY-MM-DD), or null when none is scheduled. */
  nextBilling: string | null;
  /** Status text from the API, e.g. "Active". */
  status: string;
  usedRetries: number;
  /** Cycles used, e.g. "1/12". */
  cyclesUsed: string;
};

/** Everything the detail page shows: the table row plus the extra fields of the record. */
export type SubscriptionDetail = SubscriptionRow & {
  gymmasterId: string;
  clubId: string;
  packageId: string;
  cycleId: string;
  /** The four retry slots of the current cycle: the retry date, or null while a retry has not happened. */
  retries: (string | null)[];
  allCyclesUsed: boolean;
  note: string;
  /** "2026-11-25 18:25:22" */
  createdAt: string;
  createdBy: string;
};

// ----- Billing cycles (activity timeline) -----
// API: GET /membership/v1/recurring/{subscription_id}/cycles

export type CycleApiItem = {
  id: string | number;
  id_master?: string | number | null;
  cycle_date: string; // "2026-11-25"
  status?: number | null;
};

export type CyclesListResponse = {
  status: boolean;
  message: string;
  data: CycleApiItem[];
};

/** One billing cycle of a subscription. */
export type SubscriptionCycle = {
  /** Cycle id; the retries API takes this id. */
  id: string;
  /** 1 for the earliest cycle (by date), 2 for the next, and so on. */
  number: number;
  /** Cycle date, YYYY-MM-DD. */
  date: string;
};

// ----- Filters -----

export type BillingFilter = "any" | "next-7" | "next-30" | "passed" | "none";
export type RetryFilter = "all" | "none" | "used";

export type SubscriptionFilters = {
  search: string;
  status: string; // "all" or a status label from the data
  club: string; // "all" or a club name
  packageTitle: string; // "all" or a package title
  retries: RetryFilter;
  billing: BillingFilter;
};

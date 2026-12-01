// Shapes used by the Payment Recovery page.
// When a recovery-queue API is ready, map its response to `RecoveryCase` (see ./api.ts).

/** Which stage of the recovery process a case is in. */
export type RecoveryStage = "grace" | "suspended" | "disputed" | "recovered";

/** One failed payment that needs (or needed) recovery. */
export type RecoveryCase = {
  id: string;
  subscriptionId: string;
  memberName: string;
  club: string;
  /** Why the payment failed, e.g. "Insufficient funds". */
  reason: string;
  /** Rupiah still owed. 0 when the case was recovered. */
  amountDue: number;
  /** When the charge first failed (YYYY-MM-DD). */
  failedAt: string;
  /**
   * Grace deadline (YYYY-MM-DD), or null when there is none
   * (suspended past grace, disputed case date, recovered).
   */
  graceEndsAt: string | null;
  /** Extra deadline text for disputed cases, e.g. "Case due 12 Jun". Empty otherwise. */
  deadlineNote: string;
  /** Retries used so far. */
  retriesUsed: number;
  /** Total retry slots (usually 5). */
  retriesTotal: number;
  stage: RecoveryStage;
};

export type StageFilter = "all" | RecoveryStage;

export type StageTab = {
  id: StageFilter;
  label: string;
  count: number;
  /** Tailwind text color for the big number. */
  toneClass: string;
};

/**
 * Shared recovery rules — the single source of truth for Payment Recovery and Recovery Rules.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const RECOVERY_RULES_STORAGE_KEY = "ftl-autopay-recovery-rules";

export type RecoveryRules = {
  /** Membership stays active while the member fixes the payment. */
  graceEnabled: boolean;
  /** Grace runs from the due date (1st) through this day of the month. */
  graceEndDay: number; // 7
  /** Gym entry and class booking stay open during grace. */
  graceAccess: boolean;

  autoRetry: boolean;
  /**
   * Calendar days of the charge/retry schedule.
   * First entry is the billing run; the rest are automatic retries.
   * Example: [25, 27, 29, 1, 4, 7]
   */
  retrySchedule: number[];
  retryTime: string; // "09:00 WIB"
  tryBackupCard: boolean;
  stopOnHardDecline: boolean;

  autoSuspend: boolean;
  /** What happens while suspended. */
  whileSuspended: string;
  /** Days after suspension before the subscription ends. */
  finalCutoffDays: number;

  autoReactivate: boolean;
  requireSettlement: boolean;
  resumeBillingSchedule: boolean;
  keepPriceProtection: boolean;
};

export const DEFAULT_RECOVERY_RULES: RecoveryRules = {
  graceEnabled: true,
  graceEndDay: 7,
  graceAccess: true,
  autoRetry: true,
  retrySchedule: [1, 7, 14, 25],
  retryTime: "09:00 WIB",
  tryBackupCard: false,
  stopOnHardDecline: true,
  autoSuspend: true,
  whileSuspended: "Block entry and bookings",
  finalCutoffDays: 30,
  autoReactivate: true,
  requireSettlement: true,
  resumeBillingSchedule: true,
  keepPriceProtection: true,
};

/** Automatic retries only (excludes the first billing-run attempt). */
export function retriesTotal(rules: RecoveryRules = DEFAULT_RECOVERY_RULES): number {
  return Math.max(0, rules.retrySchedule.length - 1);
}

/** "25 · 27 · 29 · 1 · 4 · 7" */
export function retryScheduleLabel(rules: RecoveryRules = DEFAULT_RECOVERY_RULES): string {
  return rules.retrySchedule.join(" · ");
}

/** "25, 27, 29 · 1, 4, 7" — same wording as the Payment Recovery footer. */
export function retryScheduleFooter(rules: RecoveryRules = DEFAULT_RECOVERY_RULES): string {
  const days = rules.retrySchedule;
  if (days.length <= 3) return days.join(", ");
  const mid = Math.ceil(days.length / 2);
  return `${days.slice(0, mid).join(", ")} · ${days.slice(mid).join(", ")}`;
}

/** "7 days · to the 7th" */
export function graceDurationLabel(rules: RecoveryRules = DEFAULT_RECOVERY_RULES): string {
  return `${rules.graceEndDay} days · to the ${ordinal(rules.graceEndDay)}`;
}

/** "7th of the month, 23:59 WIB" */
export function suspendAfterLabel(rules: RecoveryRules = DEFAULT_RECOVERY_RULES): string {
  return `${ordinal(rules.graceEndDay)} of the month, 23:59 WIB`;
}

/** "30 days after suspension" */
export function finalCutoffLabel(rules: RecoveryRules = DEFAULT_RECOVERY_RULES): string {
  return `${rules.finalCutoffDays} days after suspension`;
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** YYYY-MM-DD for the grace deadline in a given billing month (YYYY-MM). */
export function graceDeadlineForMonth(yearMonth: string, rules: RecoveryRules = DEFAULT_RECOVERY_RULES): string {
  const day = String(rules.graceEndDay).padStart(2, "0");
  return `${yearMonth}-${day}`;
}

export function loadRecoveryRules(): RecoveryRules {
  if (typeof window === "undefined") return DEFAULT_RECOVERY_RULES;
  try {
    const raw = window.localStorage.getItem(RECOVERY_RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_RECOVERY_RULES;
    const parsed = JSON.parse(raw) as Partial<RecoveryRules>;
    return {
      ...DEFAULT_RECOVERY_RULES,
      ...parsed,
      retrySchedule:
        Array.isArray(parsed.retrySchedule) && parsed.retrySchedule.length > 0
          ? parsed.retrySchedule.map(Number)
          : DEFAULT_RECOVERY_RULES.retrySchedule,
    };
  } catch {
    return DEFAULT_RECOVERY_RULES;
  }
}

export function saveRecoveryRules(rules: RecoveryRules): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RECOVERY_RULES_STORAGE_KEY, JSON.stringify(rules));
  // Same-tab listeners (Payment Recovery) do not get the storage event, so we notify them.
  window.dispatchEvent(new Event("ftl-recovery-rules-changed"));
}

/** Example timeline for the rules page (May payment that fails on the 25 Apr run). */
export type TimelineTone = "warning" | "info" | "danger";

export type TimelineNode = {
  day: string;
  date: string;
  title: string;
  description: string;
  tone: TimelineTone;
};

export function buildExampleTimeline(
  rules: RecoveryRules = DEFAULT_RECOVERY_RULES
): TimelineNode[] {
  const schedule = rules.retrySchedule;

  // Determine the month based on schedule order.
  const scheduleDates = schedule.map((day, index) => {
    let month: "Des" | "Jan" = schedule[0] >= 20 ? "Des" : "Jan";

    // Once the schedule crosses from a higher day to a lower day,
    // move from April to May.
    if (month === "Des") {
      const previousDay = schedule[index - 1];

      if (index > 0 && day < previousDay) {
        month = "Jan";
      }

      // Check whether an earlier schedule entry already crossed
      // from April into May.
      if (
        index > 0 &&
        schedule.slice(1, index + 1).some(
          (currentDay, i) => currentDay < schedule[i]
        )
      ) {
        month = "Jan";
      }
    }

    return {
      day,
      label: `${day} ${month}`,
      month,
    };
  });

  const nodes: TimelineNode[] = [];

  scheduleDates.forEach(({ day, label }, index) => {
    if (index === 0) {
      nodes.push({
        day: "Billing run",
        date: label,
        title: "First attempt fails",
        description: "May payment. April is paid, access unaffected.",
        tone: "warning",
      });
      return;
    }

    if (day === 1) {
      nodes.push({
        day: "Due date",
        date: label,
        title: `Retry ${index} · grace starts`,
        description: "Still unpaid on the 1st.",
        tone: "warning",
      });
      return;
    }

    if (day === rules.graceEndDay) {
      nodes.push({
        day: "Grace",
        date: label,
        title: "Final retry",
        description: "Deadline 23:59 WIB.",
        tone: "warning",
      });
      return;
    }

    const isEarly = day >= 20 || day <= 2;

    nodes.push({
      day: isEarly && day >= 20 ? "Window" : "Grace",
      date: label,
      title: `Retry ${index}`,
      description:
        index === 1
          ? "Push + email: update your card."
          : day === 4
            ? "Reminder: 3 days left."
            : "Automatic retry.",
      tone: "info",
    });
  });

  const lastRetry = scheduleDates[0];

  if (rules.autoSuspend && lastRetry) {
    const suspensionDay = lastRetry.day + rules.graceEndDay <= 31 ? lastRetry.day + rules.graceEndDay : lastRetry.day + rules.graceEndDay - 31;
    const suspensionMonth = lastRetry.day + rules.graceEndDay <= 31 ? lastRetry.month : lastRetry.month === "Des" ? "Jan" : "Feb";

    nodes.push({
      day: "Suspension",
      date: `${suspensionDay} ${suspensionMonth}`,
      title: "Suspended",
      description: "Entry and bookings paused until paid.",
      tone: "danger",
    });
  }

  return nodes;
}


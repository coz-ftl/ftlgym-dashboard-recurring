/**
 * Shared recovery rules — the single source of truth for Payment Recovery and Recovery Rules.
 * Saved edits are kept in localStorage until a real API exists.
 */

export const RECOVERY_RULES_STORAGE_KEY = "ftl-autopay-recovery-rules";
/** Configured row id in param_recurring_recovery_rules (for update approvals). */
export const RECOVERY_RULES_TABLE_ID_KEY = "ftl-autopay-recovery-rules-table-id";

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
};

export const DEFAULT_RECOVERY_RULES: RecoveryRules = {
  graceEnabled: true,
  graceEndDay: 7,
  graceAccess: true,
  autoRetry: true,
  retrySchedule: [1, 7, 14, 25],
  retryTime: "09:00 WIB",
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

function parseLocalRetrySchedule(value: unknown): number[] {
  if (Array.isArray(value) && value.length > 0) {
    const days = value.map(Number).filter((n) => Number.isFinite(n) && n >= 1 && n <= 31);
    if (days.length > 0) return days;
  }
  if (typeof value === "string" && value.trim()) {
    try {
      return parseLocalRetrySchedule(JSON.parse(value));
    } catch {
      const days = value
        .split(/[·,]/)
        .map((part) => Number(part.trim()))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 31);
      if (days.length > 0) return days;
    }
  }
  return DEFAULT_RECOVERY_RULES.retrySchedule;
}

export function loadRecoveryRules(): RecoveryRules {
  if (typeof window === "undefined") return DEFAULT_RECOVERY_RULES;
  try {
    const raw = window.localStorage.getItem(RECOVERY_RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_RECOVERY_RULES;
    const parsed = JSON.parse(raw) as Partial<RecoveryRules>;
    // Keep only the fields the rules still have, so values saved by older versions are dropped.
    const keys = Object.keys(DEFAULT_RECOVERY_RULES) as (keyof RecoveryRules)[];
    const rules = Object.fromEntries(
      keys.map((key) => [key, parsed[key] ?? DEFAULT_RECOVERY_RULES[key]]),
    ) as RecoveryRules;
    return {
      ...rules,
      retrySchedule: parseLocalRetrySchedule(parsed.retrySchedule),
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

export function loadRecoveryRulesTableId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(RECOVERY_RULES_TABLE_ID_KEY);
    const id = (raw ?? "").trim();
    return id || null;
  } catch {
    return null;
  }
}

export function saveRecoveryRulesTableId(tableId: string): void {
  if (typeof window === "undefined") return;
  const id = tableId.trim();
  if (!id) return;
  window.localStorage.setItem(RECOVERY_RULES_TABLE_ID_KEY, id);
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

  scheduleDates.forEach(({ day, label, month }, index) => {
    if (index === 0) {
      nodes.push({
        day: "Billing run",
        date: label,
        title: "First attempt fails",
        description: `${month} payment, access unaffected.`,
        tone: "warning",
      });
      return;
    }

    if (day === scheduleDates[scheduleDates.length - 1].day) {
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

  // Grace always ends in suspension, so the timeline always shows it.
  if (lastRetry) {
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


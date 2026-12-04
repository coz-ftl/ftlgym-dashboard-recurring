import { formatDate, formatRupiah } from "@/features/dashboard/format";
import type { SubscriptionCycle, SubscriptionDetail } from "./types";

export type TimelineTone = "success" | "warning" | "info" | "neutral";

/** A single dated event. */
export type TimelineEvent = {
  kind: "event";
  title: string;
  description: string;
  /** Date text shown under the description. */
  when: string;
  tone: TimelineTone;
};

/** One billing cycle. Its retries are loaded when the user opens it. */
export type TimelineCycle = {
  kind: "cycle";
  /** Cycle id, used to load the retries. */
  cycleId: string;
  title: string;
  when: string;
  /** True for the cycle the subscription is on now. */
  isCurrent: boolean;
  tone: TimelineTone;
};

export type TimelineItem = TimelineEvent | TimelineCycle;

/**
 * Builds the activity timeline, upcoming first:
 *   1. Next billing date
 *   2. Billing cycles up to the current one (newest first), each with its number and date
 *   3. Subscription started
 * The next billing date and start date come from the subscription record; the cycles come from the
 * cycles API.
 */
export function buildTimeline(detail: SubscriptionDetail, cycles: SubscriptionCycle[]): TimelineItem[] {
  const items: TimelineItem[] = [];

  if (detail.nextBilling) {
    const isActive = detail.status.trim().toLowerCase() === "active";
    items.push({
      kind: "event",
      title: "Next billing date",
      // Only an active subscription is sure to be charged; for others just report what is recorded.
      description: isActive
        ? `${formatRupiah(detail.monthlyPrice)} will be charged for ${detail.packageTitle}`
        : `Date on record (status: ${detail.status}) · ${formatRupiah(detail.monthlyPrice)}`,
      when: formatDate(detail.nextBilling),
      tone: isActive ? "info" : "neutral",
    });
  }

  // Stop at the current cycle: later cycles have not happened yet. When the current cycle is not
  // in the list (unknown), show them all.
  const current = cycles.find((cycle) => cycle.id === detail.cycleId);
  const shown = current ? cycles.filter((cycle) => cycle.number <= current.number) : cycles;

  // `cycles` is earliest first; show the newest first like the rest of the timeline.
  for (const cycle of [...shown].reverse()) {
    const isCurrent = cycle.id === detail.cycleId;
    items.push({
      kind: "cycle",
      cycleId: cycle.id,
      title: `Cycle ${cycle.number}`,
      when: formatDate(cycle.date),
      isCurrent,
      tone: isCurrent ? "info" : "neutral",
    });
  }

  if (detail.startDate) {
    items.push({
      kind: "event",
      title: "Subscription started",
      description: `${detail.packageTitle} · ${formatRupiah(detail.monthlyPrice)} per month`,
      when: formatDate(detail.startDate),
      tone: "success",
    });
  }

  return items;
}

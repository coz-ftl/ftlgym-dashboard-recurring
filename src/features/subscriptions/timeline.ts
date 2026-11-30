import { formatDate, formatDateTime, formatRupiah } from "@/features/dashboard/format";
import type { SubscriptionDetail } from "./types";

export type TimelineTone = "success" | "warning" | "info" | "neutral";

export type TimelineEvent = {
  title: string;
  description: string;
  /** Date (and time) text shown under the description. */
  when: string;
  tone: TimelineTone;
};

/** Shows dates nicely when the API sends one ("2026-12-03 09:00:00"), otherwise the text as it is. */
function formatMaybeDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? formatDateTime(value) : value;
}

/**
 * Builds the activity timeline from the dates the API gives us, upcoming first.
 * (There is no event-history endpoint yet, so only these dates can be shown.)
 */
export function buildTimeline(detail: SubscriptionDetail): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  if (detail.nextBilling) {
    const isActive = detail.status.trim().toLowerCase() === "active";
    events.push({
      title: "Next billing date",
      // Only an active subscription is sure to be charged; for others just report what is recorded.
      description: isActive
        ? `${formatRupiah(detail.monthlyPrice)} will be charged for ${detail.packageTitle}`
        : `Date on record (status: ${detail.status}) · ${formatRupiah(detail.monthlyPrice)}`,
      when: formatDate(detail.nextBilling),
      tone: isActive ? "info" : "neutral",
    });
  }

  // Newest retry first.
  for (let slot = detail.retries.length; slot >= 1; slot--) {
    const value = detail.retries[slot - 1];
    if (value) {
      events.push({
        title: `Payment retry ${slot}`,
        description: `Retry ${slot} of ${detail.retries.length} was used`,
        when: formatMaybeDate(value),
        tone: "warning",
      });
    }
  }

  if (detail.startDate) {
    events.push({
      title: "Subscription started",
      description: `${detail.packageTitle} · ${formatRupiah(detail.monthlyPrice)} per month`,
      when: formatDate(detail.startDate),
      tone: "success",
    });
  }

  if (detail.createdAt) {
    events.push({
      title: "Record created",
      description: detail.createdBy ? `Created by ${detail.createdBy}` : "Created in the membership system",
      when: formatDateTime(detail.createdAt),
      tone: "neutral",
    });
  }

  return events;
}

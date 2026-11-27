import {
  filterCharges,
  filterSubscriptions,
  getDateRange,
  isInRange,
} from "./filters";
import type { Charge, DashboardFilters, Subscription } from "./types";

export type DashboardSummary = {
  /** Members that match the club / membership-type filters. */
  memberCount: number;

  // Current status (not affected by the date range)
  activeMembers: number; // "Active" + "Grace Period": still subscribed
  monthlyRevenue: number; // sum of monthly prices of active members
  graceMembers: number;
  earliestGraceDeadline: string | null;
  suspendedMembers: number;

  // Inside the selected date range
  newMembers: number;
  suspendedInRange: number;
  chargeCount: number;
  paidFirstTry: number;
  recovered: number;
  failed: number;
  cancellations: number;
};

/**
 * Turns the raw arrays + the selected filters into plain numbers.
 * Pure function: same input, same output — easy to test and to move to the server later.
 */
export function summarize(
  subscriptions: Subscription[],
  charges: Charge[],
  filters: DashboardFilters,
): DashboardSummary {
  const range = getDateRange(filters.range);
  const members = filterSubscriptions(subscriptions, filters);
  const rangeCharges = filterCharges(charges, members, range);

  const subscribed = members.filter((m) => m.status === "Active" || m.status === "Grace Period");
  const grace = members.filter((m) => m.status === "Grace Period");
  const graceDeadlines = grace.map((m) => m.graceEndsAt).filter((d): d is string => Boolean(d));

  const count = (status: Charge["status"]) => rangeCharges.filter((c) => c.status === status).length;

  return {
    memberCount: members.length,

    activeMembers: subscribed.length,
    monthlyRevenue: subscribed.reduce((sum, m) => sum + m.monthlyPrice, 0),
    graceMembers: grace.length,
    earliestGraceDeadline: graceDeadlines.length ? graceDeadlines.sort()[0] : null,
    suspendedMembers: members.filter((m) => m.status === "Suspended").length,

    newMembers: members.filter((m) => isInRange(m.startedAt, range)).length,
    suspendedInRange: members.filter((m) => isInRange(m.suspendedAt, range)).length,
    chargeCount: rangeCharges.length,
    paidFirstTry: count("Paid"),
    recovered: count("Recovered"),
    failed: count("Failed"),
    cancellations: members.filter((m) => isInRange(m.cancelledAt, range)).length,
  };
}

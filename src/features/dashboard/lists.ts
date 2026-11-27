import { formatRupiah, formatShortDate } from "./format";
import { filterCharges, filterSubscriptions, getDateRange } from "./filters";
import type { Charge, ChargeStatus, DashboardFilters, Subscription } from "./types";

// ----- Recent transactions -----

export type TransactionRow = {
  id: string;
  subscriptionId: string;
  memberName: string;
  club: string;
  dueDate: string;
  amount: number;
  status: ChargeStatus;
};

/** Newest first: by due date, then by charge id. */
function newestFirst(a: Charge, b: Charge): number {
  return b.dueDate.localeCompare(a.dueDate) || b.id.localeCompare(a.id);
}

/**
 * Charges that match all filters (club, membership type and date range), newest first.
 * The "Recent transactions" card shows the first few; the CSV export uses the whole list.
 */
export function filterTransactions(
  subscriptions: Subscription[],
  charges: Charge[],
  filters: DashboardFilters,
): { charge: Charge; subscription: Subscription }[] {
  const members = filterSubscriptions(subscriptions, filters);
  const byId = new Map(members.map((m) => [m.id, m]));
  return filterCharges(charges, members, getDateRange(filters.range))
    .sort(newestFirst)
    .flatMap((charge) => {
      const subscription = byId.get(charge.subscriptionId);
      return subscription ? [{ charge, subscription }] : [];
    });
}

export function buildRecentTransactions(
  subscriptions: Subscription[],
  charges: Charge[],
  filters: DashboardFilters,
  limit = 6,
): TransactionRow[] {
  return filterTransactions(subscriptions, charges, filters)
    .slice(0, limit)
    .map(({ charge, subscription }) => ({
      id: charge.id,
      subscriptionId: subscription.id,
      memberName: subscription.memberName,
      club: subscription.club,
      dueDate: charge.dueDate,
      amount: charge.amount,
      status: charge.status,
    }));
}

// ----- Members requiring attention -----

export type AttentionRow = {
  subscriptionId: string;
  memberName: string;
  /** What is wrong, e.g. "Payment of Rp499.000 unpaid since 1 Jun". */
  issue: string;
  /** The deadline or timing, e.g. "grace ends 7 Jun". May be empty. */
  when: string;
  status: "Grace Period" | "Suspended";
};

export type AttentionList = {
  rows: AttentionRow[];
  /** All members that need attention (the card only lists the first few). */
  total: number;
};

/**
 * Members who are in a grace period or suspended (current status, so the date range is not used).
 * Grace-period members come first, with the nearest deadline on top; then suspended members, newest first.
 */
export function buildAttentionList(
  subscriptions: Subscription[],
  charges: Charge[],
  filters: Pick<DashboardFilters, "region" | "membershipType">,
  limit = 5,
): AttentionList {
  const members = filterSubscriptions(subscriptions, filters).filter(
    (m) => m.status === "Grace Period" || m.status === "Suspended",
  );

  /** The most recent unpaid charge of a member, if any. */
  const latestUnpaid = (subscriptionId: string): Charge | undefined =>
    charges
      .filter((c) => c.subscriptionId === subscriptionId && c.status === "Failed")
      .sort(newestFirst)[0];

  const rank = (m: Subscription) => (m.status === "Grace Period" ? 0 : 1);
  const sorted = [...members].sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (a.status === "Grace Period") return (a.graceEndsAt ?? "9999").localeCompare(b.graceEndsAt ?? "9999");
    return (b.suspendedAt ?? "").localeCompare(a.suspendedAt ?? "");
  });

  const rows = sorted.slice(0, limit).map((m): AttentionRow => {
    const unpaid = latestUnpaid(m.id);
    const unpaidText = unpaid
      ? `${formatRupiah(unpaid.amount)} unpaid since ${formatShortDate(unpaid.dueDate)}`
      : "No open charge";

    if (m.status === "Grace Period") {
      return {
        subscriptionId: m.id,
        memberName: m.memberName,
        issue: unpaid ? `Payment of ${unpaidText}` : "Payment overdue",
        when: m.graceEndsAt ? `grace ends ${formatShortDate(m.graceEndsAt)}` : "",
        status: "Grace Period",
      };
    }
    return {
      subscriptionId: m.id,
      memberName: m.memberName,
      issue: m.suspendedAt ? `Suspended since ${formatShortDate(m.suspendedAt)}` : "Suspended",
      when: unpaidText,
      status: "Suspended",
    };
  });

  return { rows, total: members.length };
}

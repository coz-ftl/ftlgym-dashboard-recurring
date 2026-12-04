import { filterCharges, filterSubscriptions, getDateRange } from "./filters";
import type { Charge, DashboardFilters, Subscription } from "./types";

// Used by the CSV export. The "Recent transactions" and "Members requiring attention" cards
// now come from live data: see ./liveLists.ts.

/** Newest first: by due date, then by charge id. */
function newestFirst(a: Charge, b: Charge): number {
  return b.dueDate.localeCompare(a.dueDate) || b.id.localeCompare(a.id);
}

/** Charges that match all filters (club, membership type and date range), newest first. */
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

import "server-only";
import { connection } from "next/server";
import type { BadgesBreakdown } from "@/features/dashboard/badges";
import { fetchBadges } from "@/features/dashboard/badgesApi";
import { fetchRecoveryCases } from "@/features/recovery/api";
import type { RecoveryCase } from "@/features/recovery/types";
import { fetchReports } from "@/features/reports/api";
import type { ReportsPayload } from "@/features/reports/types";
import { fetchSubscriptions } from "@/features/subscriptions/api";
import type { SubscriptionRow } from "@/features/subscriptions/types";
import { fetchTransactions } from "@/features/transactions/api";
import type { Transaction } from "@/features/transactions/types";
import { type Loaded, patchList, readList, reloadAfterWrite, startRefresh, statusOf } from "./dataStore";
import { todayInJakarta } from "./today";

// The big API lists, kept on the server (see dataStore.ts).
//
// - First visit waits for the API (about 20-30 s per list). Later visits are instant.
// - Older than 5 minutes: the old copy is shown and a reload starts in the background.
// - A failed reload keeps the last good copy and sets `refreshError`.
// - `refreshAllLists()` starts reloads without waiting; the Refresh button polls /api/data-status.
// - `await connection()` makes each read happen at request time, so the clock is not frozen at build.

async function loadBadgesForCache(): Promise<BadgesBreakdown> {
  // Current month only — year-wide queries were timing out on MySQL (~15s+).
  return fetchBadges({ asOf: await todayInJakarta() });
}

const loaders = {
  subscriptions: fetchSubscriptions,
  transactions: fetchTransactions,
  recovery: fetchRecoveryCases,
  badges: loadBadgesForCache,
  reports: fetchReports,
} as const;

export async function getSubscriptions(): Promise<Loaded<SubscriptionRow[]>> {
  await connection();
  return readList("subscriptions", loaders.subscriptions);
}

export async function getTransactions(): Promise<Loaded<Transaction[]>> {
  await connection();
  return readList("transactions", loaders.transactions);
}

export async function getRecoveryCases(): Promise<Loaded<RecoveryCase[]>> {
  await connection();
  return readList("recovery", loaders.recovery);
}

export async function getBadges(): Promise<Loaded<BadgesBreakdown>> {
  await connection();
  // v3 = current-month default window (avoids year-wide SQL timeouts).
  return readList("badges_v3", loaders.badges);
}

export async function getReports(): Promise<Loaded<ReportsPayload>> {
  await connection();
  return readList("reports", loaders.reports);
}

/** Start reloading every list in the background and return at once. */
export function refreshAllLists(): void {
  void startRefresh("subscriptions", loaders.subscriptions);
  void startRefresh("transactions", loaders.transactions);
  void startRefresh("recovery", loaders.recovery);
  void startRefresh("badges_v3", loaders.badges);
  void startRefresh("reports", loaders.reports);
}

/**
 * Call after a retry has been recorded for a billing cycle. Bumps that case's retry count in the
 * server copy right away (so the Recovery page is correct on the next render), then reloads the
 * recovery list in the background so anything the API decides (such as a status change at the
 * last retry) shows up too.
 */
export function noteRetryRecorded(cycleId: string): void {
  patchList<RecoveryCase[]>("recovery", (rows) =>
    rows.map((row) => {
      if (row.cycle_id !== cycleId) return row;
      const used = row.retriesTotal > 0 ? Math.min(row.retriesUsed + 1, row.retriesTotal) : row.retriesUsed + 1;
      return { ...row, retriesUsed: used, retriesLabel: `${used} of ${row.retriesTotal}` };
    }),
  );
  reloadAfterWrite("recovery", loaders.recovery);
}

/**
 * Call after a payment check is recorded as paid. Reloads the recovery list so the page shows
 * whatever the API decided (status change, or the case leaving the queue).
 */
export function notePaymentConfirmed(): void {
  reloadAfterWrite("recovery", loaders.recovery);
}

/** When each list was last loaded, and whether it is reloading now. */
export function listStatus() {
  return {
    subscriptions: statusOf("subscriptions"),
    transactions: statusOf("transactions"),
    recovery: statusOf("recovery"),
    badges: statusOf("badges_v3"),
    reports: statusOf("reports"),
  };
}

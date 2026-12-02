import "server-only";
import { connection } from "next/server";
import { fetchRecoveryCases } from "@/features/recovery/api";
import type { RecoveryCase } from "@/features/recovery/types";
import { fetchSubscriptions } from "@/features/subscriptions/api";
import type { SubscriptionRow } from "@/features/subscriptions/types";
import { fetchTransactions } from "@/features/transactions/api";
import type { Transaction } from "@/features/transactions/types";
import { type Loaded, readList, startRefresh, statusOf } from "./dataStore";

// The three big API lists, kept on the server (see dataStore.ts).
//
// - First visit waits for the API (about 20-30 s per list). Later visits are instant.
// - Older than 5 minutes: the old copy is shown and a reload starts in the background.
// - A failed reload keeps the last good copy and sets `refreshError`.
// - `refreshAllLists()` starts reloads without waiting; the Refresh button polls /api/data-status.
// - `await connection()` makes each read happen at request time, so the clock is not frozen at build.

const loaders = {
  subscriptions: fetchSubscriptions,
  transactions: fetchTransactions,
  recovery: fetchRecoveryCases,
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

/** Start reloading every list in the background and return at once. */
export function refreshAllLists(): void {
  void startRefresh("subscriptions", loaders.subscriptions);
  void startRefresh("transactions", loaders.transactions);
  void startRefresh("recovery", loaders.recovery);
}

/** When each list was last loaded, and whether it is reloading now. */
export function listStatus() {
  return {
    subscriptions: statusOf("subscriptions"),
    transactions: statusOf("transactions"),
    recovery: statusOf("recovery"),
  };
}

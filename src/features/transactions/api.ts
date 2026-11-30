import { dummyTransactions } from "./data";
import type { Transaction } from "./types";

/**
 * All transactions, newest first.
 *
 * DUMMY for now. When the API is ready, call it here, map the response to `Transaction`
 * (see ./types.ts) and return the list: the page, filters, summary and export keep working.
 * To show a failure on the page, throw an error and catch it in TransactionsData
 * (SubscriptionsData does the same for the subscriptions API).
 */
export async function fetchTransactions(): Promise<Transaction[]> {
  return dummyTransactions;
}

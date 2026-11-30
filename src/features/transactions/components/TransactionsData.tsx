import { fetchTransactions } from "../api";
import { DUMMY_TODAY } from "../data";
import { TransactionsView } from "./TransactionsView";

/**
 * Server component: loads the transactions, then hands them to the interactive table.
 * Wrap it in <Suspense> (see the page).
 *
 * When the API is connected: catch errors here and show an error card, and pass today's date in Jakarta
 * time instead of DUMMY_TODAY — SubscriptionsData shows both.
 */
export async function TransactionsData() {
  const rows = await fetchTransactions();
  return <TransactionsView rows={rows} today={DUMMY_TODAY} />;
}

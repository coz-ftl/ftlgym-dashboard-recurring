import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { todayInJakarta } from "@/lib/today";
import { fetchTransactions } from "../api";
import type { Transaction } from "../types";
import { TransactionsView } from "./TransactionsView";

/**
 * Server component: loads the payments from the API on every request,
 * then hands them to the interactive table. Wrap it in <Suspense> (see the page).
 */
export async function TransactionsData() {
  let rows: Transaction[];
  try {
    rows = await fetchTransactions();
  } catch (error) {
    unstable_rethrow(error); // let Next.js handle its own internal signals
    return <ApiErrorCard title="Couldn’t load transactions" error={error} />;
  }

  return <TransactionsView rows={rows} today={todayInJakarta()} />;
}

import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { StaleNotice } from "@/components/ui/StaleNotice";
import type { Loaded } from "@/lib/dataStore";
import { getTransactions } from "@/lib/cachedData";
import { todayInJakarta } from "@/lib/today";
import type { Transaction } from "../types";
import { TransactionsView } from "./TransactionsView";

/**
 * Server component: loads the payments (from the server store, see cachedData.ts),
 * then hands them to the interactive table. Wrap it in <Suspense> (see the page).
 */
export async function TransactionsData() {
  let loaded: Loaded<Transaction[]>;
  try {
    loaded = await getTransactions();
  } catch (error) {
    unstable_rethrow(error); // let Next.js handle its own internal signals
    return <ApiErrorCard title="Couldn’t load transactions" error={error} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />}
      <TransactionsView rows={loaded.data} today={await todayInJakarta()} />
    </div>
  );
}

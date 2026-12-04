import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getRecoveryCases, getTransactions } from "@/lib/cachedData";
import { todayInJakarta } from "@/lib/today";
import { buildAttentionList, buildRecentTransactions } from "../liveLists";
import { AttentionList } from "./AttentionList";
import { ListCardLoading } from "./ListCard";
import { RecentTransactions } from "./RecentTransactions";

/**
 * The two list cards of the dashboard, built from live data:
 *   Recent transactions          <- Transactions API
 *   Members requiring attention  <- Payment Recovery API
 * Each card loads (and fails) on its own, so one slow or broken API does not block the other.
 * The data comes from the server store (see lib/cachedData.ts), so it is usually ready at once.
 * Renders two grid items; place it inside the grid of DashboardOverview.
 */
export function DashboardLists() {
  return (
    <>
      <Suspense fallback={<ListCardLoading title="Recent transactions" />}>
        <RecentTransactionsData />
      </Suspense>
      <Suspense fallback={<ListCardLoading title="Members requiring attention" />}>
        <AttentionData />
      </Suspense>
    </>
  );
}

async function RecentTransactionsData() {
  try {
    const loaded = await getTransactions();
    return (
      <RecentTransactions
        rows={buildRecentTransactions(loaded.data)}
        notice={loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />}
      />
    );
  } catch (error) {
    unstable_rethrow(error);
    return <ApiErrorCard title="Couldn't load recent transactions" error={error} />;
  }
}

async function AttentionData() {
  try {
    const loaded = await getRecoveryCases();
    const list = buildAttentionList(loaded.data, await todayInJakarta());
    return (
      <AttentionList
        {...list}
        notice={loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />}
      />
    );
  } catch (error) {
    unstable_rethrow(error);
    return <ApiErrorCard title="Couldn't load members requiring attention" error={error} />;
  }
}

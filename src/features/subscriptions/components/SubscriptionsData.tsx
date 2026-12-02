import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getSubscriptions } from "@/lib/cachedData";
import type { Loaded } from "@/lib/dataStore";
import { todayInJakarta } from "@/lib/today";
import type { SubscriptionRow } from "../types";
import { SubscriptionsView } from "./SubscriptionsView";

/**
 * Server component: loads the subscriptions (from the server store, see cachedData.ts),
 * then hands them to the interactive table. Wrap it in <Suspense> (see the page).
 */
export async function SubscriptionsData() {
  let loaded: Loaded<SubscriptionRow[]>;
  try {
    loaded = await getSubscriptions();
  } catch (error) {
    unstable_rethrow(error); // let Next.js handle its own internal signals
    return <ApiErrorCard title="Couldn’t load subscriptions" error={error} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />}
      <SubscriptionsView rows={loaded.data} today={await todayInJakarta()} />
    </div>
  );
}

import { unstable_rethrow } from "next/navigation";
import { fetchSubscriptions } from "../api";
import type { SubscriptionRow } from "../types";
import { ApiErrorCard } from "./ApiErrorCard";
import { SubscriptionsView } from "./SubscriptionsView";

/** Today's date in Jakarta time, as YYYY-MM-DD. */
function todayInJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

/**
 * Server component: loads the subscriptions from the API on every request,
 * then hands them to the interactive table. Wrap it in <Suspense> (see the page).
 */
export async function SubscriptionsData() {
  let rows: SubscriptionRow[];
  try {
    rows = await fetchSubscriptions();
  } catch (error) {
    unstable_rethrow(error); // let Next.js handle its own internal signals
    return <ApiErrorCard title="Couldn’t load subscriptions" error={error} />;
  }

  return <SubscriptionsView rows={rows} today={todayInJakarta()} />;
}

import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { todayInJakarta } from "@/lib/today";
import { fetchSubscriptions } from "../api";
import type { SubscriptionRow } from "../types";
import { SubscriptionsView } from "./SubscriptionsView";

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

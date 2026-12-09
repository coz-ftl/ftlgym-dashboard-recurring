import { unstable_rethrow } from "next/navigation";
import { getBadges, getRecoveryCases, getReports, getSubscriptions, getTransactions } from "@/lib/cachedData";

/**
 * Preloads the big API lists into the server cache, so Subscriptions, Transactions and
 * Payment Recovery open instantly. Renders nothing; wrap it in <Suspense fallback={null}>.
 * Only mounted from the signed-in dashboard layout.
 * Errors are ignored here; each page shows its own error card when it loads the data.
 */
export async function DataWarmup() {
  const results = await Promise.allSettled([
    getSubscriptions(),
    getTransactions(),
    getRecoveryCases(),
    getBadges(),
    getReports(),
  ]);
  for (const result of results) {
    if (result.status === "rejected") unstable_rethrow(result.reason);
  }
  return null;
}

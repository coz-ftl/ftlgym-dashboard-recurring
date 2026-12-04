import { notFound, unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { RecurringApiError } from "@/lib/recurringApi";
import { fetchCycles, fetchSubscriptionDetail } from "../api";
import { SubscriptionDetailView } from "./SubscriptionDetailView";

/**
 * Server component: reads the id from the URL, loads that subscription and its billing cycles
 * from the API (two calls at the same time) and shows them. Wrap it in <Suspense> (see the page).
 * The subscription is required; if only the cycles fail, the page still opens and the timeline says so.
 */
export async function SubscriptionDetailData({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const subscriptionId = decodeURIComponent(id);

  const [detailResult, cyclesResult] = await Promise.allSettled([
    fetchSubscriptionDetail(subscriptionId),
    fetchCycles(subscriptionId),
  ]);

  if (detailResult.status === "rejected") {
    unstable_rethrow(detailResult.reason);
    return <ApiErrorCard title="Couldn’t load this subscription" error={detailResult.reason} />;
  }

  const detail = detailResult.value;
  if (!detail) notFound(); // shows ./not-found.tsx

  let cycles: Awaited<ReturnType<typeof fetchCycles>> = [];
  let cyclesError: string | undefined;
  if (cyclesResult.status === "fulfilled") {
    cycles = cyclesResult.value;
  } else {
    unstable_rethrow(cyclesResult.reason);
    cyclesError =
      cyclesResult.reason instanceof RecurringApiError
        ? cyclesResult.reason.message
        : "Something went wrong while loading.";
  }

  return <SubscriptionDetailView detail={detail} cycles={cycles} cyclesError={cyclesError} />;
}

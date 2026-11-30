import { notFound, unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { fetchSubscriptionDetail } from "../api";
import type { SubscriptionDetail } from "../types";
import { SubscriptionDetailView } from "./SubscriptionDetailView";

/**
 * Server component: reads the id from the URL, loads that subscription from the API
 * and shows it. Wrap it in <Suspense> (see the page).
 */
export async function SubscriptionDetailData({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let detail: SubscriptionDetail | null;
  try {
    detail = await fetchSubscriptionDetail(decodeURIComponent(id));
  } catch (error) {
    unstable_rethrow(error);
    return <ApiErrorCard title="Couldn’t load this subscription" error={error} />;
  }

  if (!detail) notFound(); // shows ./not-found.tsx

  return <SubscriptionDetailView detail={detail} />;
}

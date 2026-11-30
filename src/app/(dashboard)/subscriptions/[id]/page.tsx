import { Suspense } from "react";
import { SubscriptionDetailData } from "@/features/subscriptions/components/SubscriptionDetailData";
import { BackToSubscriptions } from "@/features/subscriptions/components/SubscriptionDetailView";

// The id comes from the URL (/subscriptions/<id>), so this page is rendered per request.
export default function SubscriptionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="flex flex-col gap-5">
      <BackToSubscriptions />
      {/* The back link shows immediately; the details stream in once the API has answered. */}
      <Suspense
        fallback={
          <div
            role="status"
            className="animate-pulse rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
          >
            Loading subscription…
          </div>
        }
      >
        <SubscriptionDetailData params={params} />
      </Suspense>
    </div>
  );
}

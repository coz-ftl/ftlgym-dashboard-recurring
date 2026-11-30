import { Suspense } from "react";
import { NavPageHeader } from "@/components/ui/PageHeader";
import { SubscriptionsData } from "@/features/subscriptions/components/SubscriptionsData";

export default function SubscriptionsPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="subscriptions" />
      {/* The header shows immediately; the table streams in once the API has answered. */}
      <Suspense
        fallback={
          <div
            role="status"
            className="animate-pulse rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
          >
            Loading subscriptions…
          </div>
        }
      >
        <SubscriptionsData />
      </Suspense>
    </div>
  );
}

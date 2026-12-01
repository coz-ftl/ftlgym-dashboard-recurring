import { Suspense } from "react";
import { NavPageHeader } from "@/components/ui/PageHeader";
import { RecoveryData } from "@/features/recovery/components/RecoveryData";

export default function RecoveryQueuePage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="recovery-queue" />
      <Suspense
        fallback={
          <div
            role="status"
            className="animate-pulse rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
          >
            Loading recovery queue…
          </div>
        }
      >
        <RecoveryData />
      </Suspense>
    </div>
  );
}

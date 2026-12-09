import { Suspense } from "react";
import { NavPageHeader } from "@/components/ui/PageHeader";
import { ApprovalsView } from "@/features/approvals/components/ApprovalsView";

export default function ApprovalsPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="approvals" />
      <Suspense
        fallback={
          <p
            role="status"
            className="rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
          >
            Loading approvals…
          </p>
        }
      >
        <ApprovalsView />
      </Suspense>
    </div>
  );
}

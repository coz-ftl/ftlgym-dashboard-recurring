import { Suspense } from "react";
import { NavPageHeader } from "@/components/ui/PageHeader";
import { DashboardData } from "@/features/dashboard/components/DashboardData";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="dashboard" />
      <Suspense
        fallback={
          <div
            role="status"
            className="animate-pulse rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
          >
            Loading dashboard…
          </div>
        }
      >
        <DashboardData />
      </Suspense>
    </div>
  );
}

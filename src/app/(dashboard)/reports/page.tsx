import { Suspense } from "react";
import { ReportsData } from "@/features/reports/components/ReportsData";

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="animate-pulse rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
        >
          Loading reports…
        </div>
      }
    >
      <ReportsData />
    </Suspense>
  );
}

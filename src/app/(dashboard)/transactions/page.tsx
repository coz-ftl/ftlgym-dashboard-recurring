import { Suspense } from "react";
import { NavPageHeader } from "@/components/ui/PageHeader";
import { TransactionsData } from "@/features/transactions/components/TransactionsData";

export default function TransactionsPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="transactions" />
      {/* The header shows immediately; the table streams in once the data is ready. */}
      <Suspense
        fallback={
          <div
            role="status"
            className="animate-pulse rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-slate"
          >
            Loading transactions…
          </div>
        }
      >
        <TransactionsData />
      </Suspense>
    </div>
  );
}

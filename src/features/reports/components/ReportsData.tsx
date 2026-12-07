import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getReports } from "@/lib/cachedData";
import type { Loaded } from "@/lib/dataStore";
import { todayInJakarta } from "@/lib/today";
import type { ReportsPayload } from "../types";
import { ReportsView } from "./ReportsView";

/**
 * Server component: loads the reports (from the server store, see cachedData.ts), reads today's
 * date per request, then renders the interactive page. Wrap it in <Suspense> (see the page).
 */
export async function ReportsData() {
  let loaded: Loaded<ReportsPayload>;
  try {
    loaded = await getReports();
  } catch (error) {
    unstable_rethrow(error); // let Next.js handle its own internal signals
    return <ApiErrorCard title="Couldn’t load reports" error={error} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />}
      <ReportsView data={loaded.data} today={await todayInJakarta()} />
    </div>
  );
}

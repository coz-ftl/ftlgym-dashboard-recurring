import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getRecoveryCases } from "@/lib/cachedData";
import type { Loaded } from "@/lib/dataStore";
import { todayInJakarta } from "@/lib/today";
import type { RecoveryCase } from "../types";
import { RecoveryView } from "./RecoveryView";

/**
 * Server component: loads the recovery cases (from the server store, see cachedData.ts),
 * then hands them to the interactive table. Wrap it in <Suspense> (see the page).
 */
export async function RecoveryData() {
  let loaded: Loaded<RecoveryCase[]>;
  try {
    loaded = await getRecoveryCases();
  } catch (error) {
    unstable_rethrow(error);
    return <ApiErrorCard title="Couldn’t load payment recovery" error={error} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />}
      <RecoveryView rows={loaded.data} today={await todayInJakarta()} />
    </div>
  );
}

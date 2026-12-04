import { unstable_rethrow } from "next/navigation";
import { ApiErrorCard } from "@/components/ui/ApiErrorCard";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getBadges } from "@/lib/cachedData";
import { todayInJakarta } from "@/lib/today";
import { DashboardLists } from "./DashboardLists";
import { DashboardOverview } from "./DashboardOverview";

/**
 * Server component: loads the monthly breakdown (from the server store) and hands it to the
 * interactive dashboard. The two list cards load on their own (see DashboardLists).
 */
export async function DashboardData() {
  const today = await todayInJakarta();
  const lists = <DashboardLists />;

  try {
    const loaded = await getBadges();
    return (
      <DashboardOverview
        badges={loaded.data}
        today={today}
        figuresNotice={
          loaded.refreshError && <StaleNotice fetchedAt={loaded.fetchedAt} error={loaded.refreshError} />
        }
        lists={lists}
      />
    );
  } catch (error) {
    unstable_rethrow(error);
    return (
      <DashboardOverview
        badges={null}
        today={today}
        figuresError={<ApiErrorCard title="Couldn’t load dashboard figures" error={error} />}
        lists={lists}
      />
    );
  }
}

import { todayInJakarta } from "@/lib/today";
import { ReportsView } from "./ReportsView";

/**
 * Server component: reads today's date (Jakarta) per request, then renders the interactive page.
 * Wrap it in <Suspense> (see the page) so the rest of the route is not blocked.
 */
export async function ReportsData() {
  return <ReportsView today={await todayInJakarta()} />;
}

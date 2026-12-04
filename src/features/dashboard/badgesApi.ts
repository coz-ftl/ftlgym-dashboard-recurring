import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { BadgesBreakdown } from "./badges";

const BADGES_PATH = "/membership/v1/recurring/dashboard/badges/breakdown?group_by=month_club";

type BadgesResponse = {
  status: boolean;
  message: string;
  data?: BadgesBreakdown | null;
};

/** Load the monthly breakdown per club (one call; the server store keeps it between visits). */
export async function fetchBadges(): Promise<BadgesBreakdown> {
  const body = await callApi<BadgesResponse>(BADGES_PATH);
  if (!body) throw new RecurringApiError("The API could not find the dashboard breakdown (HTTP 404).");
  if (!body.data || !Array.isArray(body.data.items) || !body.data.totals) {
    throw new RecurringApiError(body.message || "The dashboard breakdown was not in the expected format.");
  }
  return body.data;
}

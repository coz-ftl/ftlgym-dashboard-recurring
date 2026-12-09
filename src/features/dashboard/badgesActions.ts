"use server";

import { unstable_rethrow } from "next/navigation";
import { RecurringApiError } from "@/lib/recurringApi";
import type { BadgesBreakdown } from "./badges";
import { fetchBadges } from "./badgesApi";

export type BadgesLoadResult =
  | { ok: true; data: BadgesBreakdown }
  | { ok: false; message: string; hint?: string };

/** Load badges for an explicit date range (used when the dashboard filters change). */
export async function loadBadgesAction(
  dateFrom: string,
  dateTo: string,
): Promise<BadgesLoadResult> {
  try {
    const data = await fetchBadges({ dateFrom, dateTo });
    return { ok: true, data };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint };
    }
    return { ok: false, message: "Couldn’t load dashboard figures." };
  }
}

"use server";

import { unstable_rethrow } from "next/navigation";
import { RecurringApiError } from "@/lib/recurringApi";
import { fetchAuditsPage } from "./api";
import { AUDIT_LOG_PAGE_SIZE, type AuditsPage } from "./types";

export type AuditsAllLoadResult =
  | { ok: true; entries: AuditsPage["entries"] }
  | { ok: false; message: string; hint?: string; entries: AuditsPage["entries"] };

/** Load every audit page so the UI can filter and paginate on the client. */
export async function loadAllAuditsAction(): Promise<AuditsAllLoadResult> {
  try {
    const collected: AuditsPage["entries"] = [];
    let offset = 0;
    let total = Number.POSITIVE_INFINITY;
    const limit = AUDIT_LOG_PAGE_SIZE;

    while (offset < total) {
      const page = await fetchAuditsPage({ offset, limit });
      collected.push(...page.entries);
      total = page.total;
      offset += page.entries.length;
      if (page.entries.length === 0) break;
    }

    return { ok: true, entries: collected };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RecurringApiError) {
      return { ok: false, message: error.message, hint: error.hint, entries: [] };
    }
    return {
      ok: false,
      message: "Couldn’t load the audit log from the database.",
      entries: [],
    };
  }
}

import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { BadgeItem, BadgeMetric, BadgeTotals, BadgesBreakdown } from "./badges";

const BADGES_PATH = "/membership/v1/recurring/dashboard/badges/breakdown";

type BadgesResponse = {
  status: boolean;
  message: string;
  data?: {
    totals?: Partial<Record<keyof BadgeTotals, Partial<BadgeMetric> | null>> | null;
    items?: Array<Partial<BadgeItem> & Record<string, unknown>> | null;
  } | null;
  meta?: {
    date_from?: string | null;
    date_to?: string | null;
    group_by?: string | null;
  } | null;
};

function asMetric(value: unknown): BadgeMetric {
  if (!value || typeof value !== "object") return { count: 0, amount: 0 };
  const row = value as Record<string, unknown>;
  return {
    count: Number(row.count) || 0,
    amount: Number(row.amount) || 0,
  };
}

function asTotals(raw: BadgesResponse["data"]): BadgeTotals {
  const totals = raw?.totals ?? {};
  return {
    active: asMetric(totals.active),
    paid: asMetric(totals.paid),
    failed: asMetric(totals.failed),
    freeze: asMetric(totals.freeze),
    terminate: asMetric(totals.terminate),
  };
}

function asItem(row: Partial<BadgeItem> & Record<string, unknown>): BadgeItem {
  return {
    month: String(row.month ?? "").trim(),
    year: Number(row.year) || 0,
    month_label: String(row.month_label ?? "").trim(),
    club_id: Number(row.club_id) || 0,
    club: String(row.club ?? "").trim(),
    active: asMetric(row.active),
    paid: asMetric(row.paid),
    failed: asMetric(row.failed),
    freeze: asMetric(row.freeze),
    terminate: asMetric(row.terminate),
  };
}

/** Default window: the month of `asOf` only (matches dashboard default filters; keeps the SQL small). */
function defaultRange(asOf: string): { dateFrom: string; dateTo: string } {
  const month = asOf.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const dateTo = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { dateFrom: `${month}-01`, dateTo };
}

function friendlyBadgesError(message: string): RecurringApiError {
  const lower = message.toLowerCase();
  if (
    lower.includes("timed out") ||
    lower.includes("lost connection") ||
    lower.includes("operationalerror") ||
    lower.includes("pymysql")
  ) {
    return new RecurringApiError(
      "The dashboard figures query timed out on the database.",
      "Try a shorter date range. If it keeps failing, the badges breakdown SQL needs optimization on the backend.",
    );
  }
  // Avoid dumping multi-line SQL into the UI.
  const firstLine = message.split(/\r?\n/)[0]?.trim() || message;
  const short = firstLine.length > 220 ? `${firstLine.slice(0, 220)}…` : firstLine;
  return new RecurringApiError(short);
}

/**
 * Load the monthly breakdown per club.
 * GET …/badges/breakdown?group_by=month_club&date_from=&date_to=
 */
export async function fetchBadges(options?: {
  dateFrom?: string;
  dateTo?: string;
  /** Used to pick the default month when dates are omitted (YYYY-MM-DD). */
  asOf?: string;
}): Promise<BadgesBreakdown> {
  const asOf = options?.asOf?.trim() || new Date().toISOString().slice(0, 10);
  const range =
    options?.dateFrom && options?.dateTo
      ? { dateFrom: options.dateFrom, dateTo: options.dateTo }
      : defaultRange(asOf);

  const params = new URLSearchParams({
    group_by: "month_club",
    date_from: range.dateFrom,
    date_to: range.dateTo,
  });

  try {
    const body = await callApi<BadgesResponse>(`${BADGES_PATH}?${params.toString()}`);
    if (!body) throw new RecurringApiError("The API could not find the dashboard breakdown (HTTP 404).");
    if (!body.data || !Array.isArray(body.data.items) || !body.data.totals) {
      throw new RecurringApiError(body.message || "The dashboard breakdown was not in the expected format.");
    }

    return {
      totals: asTotals(body.data),
      items: body.data.items.map(asItem).filter((item) => item.month),
    };
  } catch (error) {
    if (error instanceof RecurringApiError) {
      throw friendlyBadgesError(error.message);
    }
    throw error;
  }
}

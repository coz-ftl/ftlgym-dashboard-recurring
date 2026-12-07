import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type { ReportsPayload } from "./types";

const REPORTS_PATH = "/membership/v1/recurring/reports";

type ReportsResponse = {
  status: boolean;
  message: string;
  data?: {
    defaultReportId: string;
    reports: ReportsPayload["reports"];
    clubPerformance: ReportsPayload["clubPerformance"];
  } | null;
  meta?: { month_from?: string | null; month_to?: string | null } | null;
};

/** Load the report set (one call; the server store keeps it between visits). */
export async function fetchReports(): Promise<ReportsPayload> {
  const body = await callApi<ReportsResponse>(REPORTS_PATH);
  if (!body) throw new RecurringApiError("The API could not find the reports (HTTP 404).");
  const data = body.data;
  if (!data || !Array.isArray(data.reports) || !Array.isArray(data.clubPerformance)) {
    throw new RecurringApiError(body.message || "The reports were not in the expected format.");
  }
  return {
    defaultReportId: data.defaultReportId,
    reports: data.reports,
    clubPerformance: data.clubPerformance,
    monthFrom: body.meta?.month_from ?? null,
    monthTo: body.meta?.month_to ?? null,
  };
}

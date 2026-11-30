import "server-only";
import type {
  RecurringDetailApi,
  RecurringDetailResponse,
  RecurringListResponse,
  RecurringRecordBase,
  SubscriptionDetail,
  SubscriptionRow,
} from "./types";

// Server-only: the token never reaches the browser, and there is no CORS problem
// because the request is made by the Next.js server, not by the page.
//
// Settings live in .env.local:
//   RECURRING_API_BASE_URL=http://127.0.0.1:8000
//   RECURRING_API_TOKEN=<your token>        (sent as "Authorization: Bearer <token>")

const DEFAULT_BASE_URL = "http://127.0.0.1:8000";
const LIST_PATH = "/membership/v1/recurring?offset=0&limit=-1"; // limit=-1 returns every record
const DETAIL_PATH = "/membership/v1/recurring"; // + "/{id}"
const RETRY_SLOTS = 4;

/** An error whose message is safe and clear enough to show on the page. */
export class SubscriptionsApiError extends Error {
  constructor(
    message: string,
    /** A short tip on how to fix it, shown under the message. */
    readonly hint?: string,
  ) {
    super(message);
    this.name = "SubscriptionsApiError";
  }
}

/** "2026-11-25 00:00:00" -> "2026-11-25" */
function dateOnly(value: string | null | undefined): string | null {
  return value ? value.slice(0, 10) : null;
}

function toRow(plan: RecurringRecordBase, usedRetries: number): SubscriptionRow {
  return {
    id: String(plan.id),
    memberId: String(plan.member_id),
    memberName: plan.member_name?.trim() ?? "",
    phone: plan.phone_member ?? "",
    clubName: plan.club_name ?? "",
    packageTitle: plan.package_title ?? "",
    categoryTitle: plan.category_title ?? "",
    monthlyPrice: plan.package_price ?? 0,
    startDate: dateOnly(plan.start_date) ?? "",
    nextBilling: dateOnly(plan.next_cycle),
    status: plan.status_label ?? "Unknown",
    usedRetries,
    cyclesUsed: plan.membership_used ?? "",
  };
}

/**
 * GET one path from the API and return the parsed body.
 * Returns null when the API answers 404 (the record does not exist).
 */
async function callApi<T extends { status: boolean; message: string }>(path: string): Promise<T | null> {
  const baseUrl = (process.env.RECURRING_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const token = process.env.RECURRING_API_TOKEN;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      cache: "no-store", // always show current data
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new SubscriptionsApiError(
      `Could not reach the API at ${baseUrl}.`,
      "Check that the backend is running, or change RECURRING_API_BASE_URL in .env.local.",
    );
  }

  if (response.status === 404) return null;

  if (response.status === 401 || response.status === 403) {
    throw new SubscriptionsApiError(
      `The API refused the request (HTTP ${response.status}).`,
      token
        ? "The token may be wrong or expired. Update RECURRING_API_TOKEN in .env.local."
        : "Set RECURRING_API_TOKEN in .env.local, then restart the dev server.",
    );
  }
  if (!response.ok) {
    throw new SubscriptionsApiError(`The API answered with an error (HTTP ${response.status}).`);
  }

  let body: T;
  try {
    body = (await response.json()) as T;
  } catch {
    throw new SubscriptionsApiError("The API response was not valid JSON.");
  }
  if (!body.status) {
    throw new SubscriptionsApiError(body.message || "The API reported a failure.");
  }
  return body;
}

/** Every subscription, for the table. */
export async function fetchSubscriptions(): Promise<SubscriptionRow[]> {
  const body = await callApi<RecurringListResponse>(LIST_PATH);
  if (!body) throw new SubscriptionsApiError("The API could not find the subscription list (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new SubscriptionsApiError(body.message || "The API response was not in the expected format.");
  }
  return body.data.map((plan) => toRow(plan, plan.used_retries ?? 0));
}

function toDetail(plan: RecurringDetailApi): SubscriptionDetail {
  // The record lists every billing cycle. The retries shown belong to the current cycle (cycle_id).
  const cycle = plan.cycles?.find((c) => c.id === plan.cycle_id);
  const retries = Array.from({ length: RETRY_SLOTS }, (_, i) => cycle?.retries?.[i]?.date ?? null);

  return {
    ...toRow(plan, cycle?.retry_count ?? retries.filter(Boolean).length),
    gymmasterId: plan.member_id_gymmaster == null ? "" : String(plan.member_id_gymmaster),
    clubId: plan.club_id == null ? "" : String(plan.club_id),
    packageId: plan.package_id == null ? "" : String(plan.package_id),
    cycleId: plan.cycle_id == null ? "" : String(plan.cycle_id),
    retries,
    allCyclesUsed: Boolean(plan.all_cycles_used),
    note: plan.note?.trim() ?? "",
    createdAt: plan.created_at ?? "",
    createdBy: plan.created_by_name?.trim() ?? "",
  };
}

/** One subscription by id (a single API call), or null when there is none. */
export async function fetchSubscriptionDetail(id: string): Promise<SubscriptionDetail | null> {
  const body = await callApi<RecurringDetailResponse>(`${DETAIL_PATH}/${encodeURIComponent(id)}`);
  if (!body?.data) return null;
  return toDetail(body.data);
}

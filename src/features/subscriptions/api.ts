import "server-only";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import type {
  CyclesListResponse,
  RecurringDetailApi,
  RecurringDetailResponse,
  RecurringListResponse,
  RecurringRecordBase,
  SubscriptionCycle,
  SubscriptionDetail,
  SubscriptionRow,
} from "./types";

const LIST_PATH = "/membership/v1/recurring?offset=0&limit=-1"; // limit=-1 returns every record
const DETAIL_PATH = "/membership/v1/recurring"; // + "/{id}"
const RETRY_SLOTS = 4;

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

/** Every subscription, for the table. */
export async function fetchSubscriptions(): Promise<SubscriptionRow[]> {
  const body = await callApi<RecurringListResponse>(LIST_PATH);
  if (!body) throw new RecurringApiError("The API could not find the subscription list (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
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

/** Every billing cycle of one subscription, earliest first, numbered 1, 2, 3... by date. */
export async function fetchCycles(subscriptionId: string): Promise<SubscriptionCycle[]> {
  const body = await callApi<CyclesListResponse>(`${DETAIL_PATH}/${encodeURIComponent(subscriptionId)}/cycles`);
  if (!body) throw new RecurringApiError("The API could not find the billing cycles of this subscription (HTTP 404).");
  if (!Array.isArray(body.data)) {
    throw new RecurringApiError(body.message || "The API response was not in the expected format.");
  }
  return body.data
    .map((cycle) => ({ id: String(cycle.id), date: dateOnly(cycle.cycle_date) ?? "" }))
    .filter((cycle) => cycle.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((cycle, index) => ({ ...cycle, number: index + 1 }));
}
